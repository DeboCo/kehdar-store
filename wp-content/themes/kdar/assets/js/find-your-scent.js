/* K.DAR Find Your Scent (K.INTELLIGENCE). Spec: docs/superpowers/specs/2026-12-01-find-your-scent-design.md.
   Questions one at a time (Quick or More detail), up to 5 results with "Show me others", and a "describe what you
   like" box. The server keeps nothing: answers, shown products and the last request live in sessionStorage
   ('kdar-scent-v1') until "Start over"; a broken or old stored state just starts clean. */
( function () {
	'use strict';

	var root = document.querySelector( '[data-kdar-scent]' );
	var cfg = window.kdarScent;
	if ( ! root || ! cfg ) {
		return;
	}
	var L = cfg.labels;
	var KEY = 'kdar-scent-v1';
	var questions = {}; // mode => question list from the server
	var state = fresh();
	var busy = false;
	// Which request owns the view: every render and every request takes a new number, and an answer that arrives
	// after the shopper has moved on (switched mode, started over, changed an answer) is dropped.
	var view = 0;
	var focusNext = null; // after a re-render: { option: id } | { heading: true } | { search: true } | { mode: m }

	function fresh() {
		return { v: 1, mode: 'quick', answers: {}, step: 0, shown: { questions: [], chat: [] }, chat: [], last: null };
	}

	function isStrList( a ) {
		return Array.isArray( a ) && a.every( function ( x ) {
			return typeof x === 'string';
		} );
	}

	function load() {
		var raw = null;
		try {
			raw = JSON.parse( sessionStorage.getItem( KEY ) || 'null' );
		} catch ( e ) {
			raw = null;
		}
		if ( ! raw || raw.v !== 1 || ( raw.mode !== 'quick' && raw.mode !== 'complete' ) || ! raw.answers || typeof raw.answers !== 'object' || Array.isArray( raw.answers ) ||
			typeof raw.step !== 'number' || ! raw.shown || ! isStrList( raw.shown.questions ) || ! isStrList( raw.shown.chat ) || ! isStrList( raw.chat ) ) {
			return fresh();
		}
		if ( raw.last && ( typeof raw.last !== 'object' || ! raw.last.request || ! raw.last.kind ) ) {
			raw.last = null;
		}
		return raw;
	}

	// Set by "Show me others" until its results are drawn (not saved: a reload must not move focus).
	var moreAsked = false;

	function save() {
		try {
			sessionStorage.setItem( KEY, JSON.stringify( state ) );
		} catch ( e ) {}
	}

	function el( tag, attrs, children ) {
		var node = document.createElement( tag );
		Object.keys( attrs || {} ).forEach( function ( k ) {
			if ( k === 'text' ) {
				node.textContent = attrs[ k ];
			} else if ( k === 'html' ) {
				node.innerHTML = attrs[ k ];
			} else if ( k.indexOf( 'on' ) === 0 ) {
				node.addEventListener( k.slice( 2 ), attrs[ k ] );
			} else if ( attrs[ k ] !== null && attrs[ k ] !== undefined && attrs[ k ] !== false ) {
				node.setAttribute( k, attrs[ k ] === true ? '' : attrs[ k ] );
			}
		} );
		( children || [] ).forEach( function ( c ) {
			if ( c ) {
				node.appendChild( typeof c === 'string' ? document.createTextNode( c ) : c );
			}
		} );
		return node;
	}

	function fmt( s ) {
		var args = Array.prototype.slice.call( arguments, 1 );
		return s.replace( /%(\d)\$s|%s/g, function ( m, n ) {
			return String( n ? args[ n - 1 ] : args[ 0 ] );
		} );
	}

	function api( path, opts ) {
		return fetch( cfg.rest + path, Object.assign( { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } }, opts || {} ) ).then( function ( res ) {
			return res.json().then( function ( body ) {
				if ( ! res.ok ) {
					var err = new Error( ( body && body.message ) || 'error' );
					err.status = res.status;
					throw err;
				}
				return body;
			} );
		} );
	}

	function getQuestions( mode ) {
		if ( questions[ mode ] ) {
			return Promise.resolve( questions[ mode ] );
		}
		return api( 'questions?mode=' + mode, { method: 'GET' } ).then( function ( body ) {
			questions[ mode ] = body.questions;
			return body.questions;
		} );
	}

	// ---- layout: mode switch, stage (question card or results), describe-it box ----
	var modes = el( 'div', { class: 'kdar-scent__modes', role: 'group', 'aria-label': L.modes } );
	var stage = el( 'div', { class: 'kdar-scent__stage' } );
	var live = el( 'div', { class: 'kdar-scent__live', 'aria-live': 'polite' } ); // announcements, visually hidden
	var errbox = el( 'p', { class: 'kdar-scent__error', role: 'alert' } );
	var form = el( 'form', { class: 'kdar-scent__chat', onsubmit: onChat } );
	var input = el( 'input', { type: 'text', id: 'kdar-scent-describe', class: 'kdar-scent__chat-input', placeholder: L.placeholder, maxlength: '500', autocomplete: 'off' } );
	form.appendChild( el( 'label', { for: 'kdar-scent-describe', class: 'kdar-scent__chat-label', text: L.describe } ) );
	form.appendChild( el( 'div', { class: 'kdar-scent__chat-row' }, [ input, el( 'button', { type: 'submit', class: 'kdar-scent__btn', text: L.go } ) ] ) );
	root.textContent = '';
	// The header row: the page's lead line (moved in from just before the tool, when it is there) beside the
	// Quick / More detail switch (scent.css).
	var head = el( 'div', { class: 'kdar-scent__head' } );
	var lead = root.previousElementSibling;
	if ( lead && lead.classList.contains( 'kdar-scent__lead' ) ) {
		head.appendChild( lead );
	}
	head.appendChild( modes );
	root.appendChild( head );
	root.appendChild( stage );
	root.appendChild( live );
	root.appendChild( errbox );
	root.appendChild( form );

	function renderModes() {
		modes.textContent = '';
		[ 'quick', 'complete' ].forEach( function ( m ) {
			modes.appendChild( el( 'button', {
				type: 'button',
				class: 'kdar-scent__mode',
				'data-mode': m,
				'aria-pressed': String( state.mode === m ),
				text: m === 'quick' ? L.quick : L.complete,
				onclick: function () {
					if ( state.mode !== m ) {
						state.mode = m;
						state.last = null;
						focusNext = { mode: m };
						save();
						render();
					}
				},
			} ) );
		} );
	}

	function answered( id ) {
		var a = state.answers[ id ];
		return a && a.state === 'answered';
	}

	function setAnswer( id, value ) {
		if ( value === null || ( Array.isArray( value ) && ! value.length ) ) {
			delete state.answers[ id ];
		} else {
			state.answers[ id ] = { state: 'answered', value: value };
		}
		save();
	}

	function render() {
		var mine = ++view;
		busy = false; // a request still on its way no longer owns the view
		renderModes();
		if ( state.last ) {
			renderLast();
			return;
		}
		getQuestions( state.mode ).then( function ( list ) {
			if ( mine === view ) {
				renderQuestion( list );
			}
		} ).catch( function ( err ) {
			if ( mine === view ) {
				showError( err );
			}
		} );
	}

	function activeQuestions( list, answers, mode ) {
		if ( mode !== 'complete' ) {
			return list;
		}
		var pick = function ( id ) {
			return answers[ id ] && answers[ id ].state === 'answered' ? answers[ id ].value : null;
		};
		var purpose = pick( 'Q-0002' );
		var level = pick( 'Q-0001' );
		return list.filter( function ( q ) {
			return ! ( q.id === 'Q-0004' && purpose === 'A-00009' ) && ! ( q.id === 'Q-0022' && ( level === 'A-00001' || level === 'A-00002' ) );
		} );
	}

	function renderQuestion( all ) {
		var list = activeQuestions( all, state.answers, state.mode );
		if ( state.step >= list.length ) {
			state.step = list.length - 1;
		}
		if ( state.step < 0 ) {
			state.step = 0;
		}
		var q = list[ state.step ];
		var card = el( 'section', { class: 'kdar-scent__question', 'aria-labelledby': 'kdar-scent-q' } );
		card.appendChild( el( 'p', { class: 'kdar-scent__step', text: fmt( L.questionOf, state.step + 1, list.length ) } ) );
		var bar = el( 'div', { class: 'kdar-scent__bar', 'aria-hidden': 'true' }, [ el( 'span', { style: 'width:' + Math.round( ( ( state.step + 1 ) / list.length ) * 100 ) + '%' } ) ] );
		card.appendChild( bar );
		card.appendChild( el( 'h2', { id: 'kdar-scent-q', class: 'kdar-scent__q', tabindex: '-1', text: q.text } ) );
		if ( answered( 'Q-0002' ) && state.answers[ 'Q-0002' ].value === 'A-00009' && q.id !== 'Q-0001' && q.id !== 'Q-0002' ) {
			card.appendChild( el( 'p', { class: 'kdar-scent__hint', text: L.giftHint } ) );
		}
		card.appendChild( control( q ) );
		var actions = el( 'div', { class: 'kdar-scent__actions' } );
		if ( state.step > 0 ) {
			actions.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__link', text: L.back, onclick: function () {
				state.step--;
				focusNext = { heading: true };
				save();
				render();
			} } ) );
		}
		actions.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__link', text: L.skip, onclick: function () {
			state.answers[ q.id ] = { state: 'skipped', value: null };
			advance( list );
		} } ) );
		actions.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__btn', text: L.next, onclick: function () {
			if ( ! answered( q.id ) ) {
				state.answers[ q.id ] = { state: 'skipped', value: null };
			}
			advance( list );
		} } ) );
		card.appendChild( actions );
		if ( Object.keys( state.answers ).some( answered ) ) {
			card.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__link kdar-scent__now', text: L.showNow, onclick: function () {
				submitQuestions( false );
			} } ) );
		}
		stage.textContent = '';
		stage.appendChild( card );
		applyFocus( card );
	}

	function applyFocus( scope ) {
		var want = focusNext;
		focusNext = null;
		if ( ! want ) {
			return;
		}
		var target = null;
		if ( want.option ) {
			target = scope.querySelector( '[data-option="' + want.option + '"]' );
		} else if ( want.search ) {
			target = scope.querySelector( '.kdar-scent__search' );
		} else if ( want.mode ) {
			target = modes.querySelector( '[data-mode="' + want.mode + '"]' );
		}
		if ( want.heading || ! target ) {
			target = scope.querySelector( 'h2' );
			live.textContent = ( scope.querySelector( '.kdar-scent__step' ) || {} ).textContent || '';
		}
		if ( target ) {
			target.focus();
		}
	}

	function advance( list ) {
		save();
		if ( state.step >= list.length - 1 ) {
			submitQuestions( false );
			return;
		}
		state.step++;
		focusNext = { heading: true };
		save();
		render();
	}

	function control( q ) {
		var box = el( 'div', { class: 'kdar-scent__control' } );
		var current = state.answers[ q.id ] && state.answers[ q.id ].state === 'answered' ? state.answers[ q.id ].value : null;
		if ( q.type === 'single_choice' || q.type === 'multiple_choice' ) {
			var multi = q.type === 'multiple_choice';
			var picked = multi ? ( Array.isArray( current ) ? current.slice() : [] ) : current;
			if ( multi ) {
				box.appendChild( el( 'p', { class: 'kdar-scent__hint', text: fmt( L.pickUpTo, q.max ) } ) );
			}
			var chips = el( 'div', { class: 'kdar-scent__chips kdar-scent__options' } );
			q.options.forEach( function ( o ) {
				var on = multi ? picked.indexOf( o.id ) !== -1 : picked === o.id;
				chips.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__chip', 'data-option': o.id, 'aria-pressed': String( on ), text: o.text, onclick: function () {
					if ( multi ) {
						var i = picked.indexOf( o.id );
						if ( i !== -1 ) {
							picked.splice( i, 1 );
						} else if ( picked.length < q.max ) {
							picked.push( o.id );
						}
						setAnswer( q.id, picked.slice() );
					} else {
						setAnswer( q.id, picked === o.id ? null : o.id );
					}
					focusNext = { option: o.id };
					render();
				} } ) );
			} );
			box.appendChild( chips );
		} else if ( q.type === 'slider' ) {
			var id = 'kdar-scent-slider-' + q.id;
			var range = el( 'input', { type: 'range', id: id, min: '0', max: '100', step: '5', value: String( current === null ? 50 : current ), 'aria-labelledby': 'kdar-scent-q', class: 'kdar-scent__range', oninput: function () {
				setAnswer( q.id, parseInt( range.value, 10 ) );
			} } );
			// A screen reader hears the end label (Light / Strong) instead of a bare number.
			var spoken = function () {
				var v = parseInt( range.value, 10 );
				range.setAttribute( 'aria-valuetext', ( v <= 33 ? q.ends[ 0 ] : ( v >= 67 ? q.ends[ 1 ] : L.balanced ) ) + ' (' + v + ')' );
			};
			range.addEventListener( 'input', spoken );
			spoken();
			box.appendChild( range );
			box.appendChild( el( 'div', { class: 'kdar-scent__ends', 'aria-hidden': 'true' }, [ el( 'span', { text: q.ends[ 0 ] } ), el( 'span', { text: q.ends[ 1 ] } ) ] ) );
		} else if ( q.type === 'autocomplete' ) {
			var single = q.id === 'Q-0024';
			var max = single ? 1 : 3;
			var chosen = single ? ( current ? [ current ] : [] ) : ( Array.isArray( current ) ? current.slice() : [] );
			var byId = {};
			q.options.forEach( function ( o ) {
				byId[ o.id ] = o.text;
			} );
			if ( single ) {
				box.appendChild( el( 'p', { class: 'kdar-scent__hint', text: L.pickOne } ) );
			}
			var picks = el( 'div', { class: 'kdar-scent__chips' } );
			chosen.forEach( function ( v ) {
				picks.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__chip', 'aria-pressed': 'true', 'aria-label': fmt( L.remove, byId[ v ] || v ), text: ( byId[ v ] || v ) + ' ×', onclick: function () {
					chosen.splice( chosen.indexOf( v ), 1 );
					setAnswer( q.id, single ? null : chosen.slice() );
					focusNext = { search: true };
					render();
				} } ) );
			} );
			box.appendChild( picks );
			if ( chosen.length < max ) {
				var search = el( 'input', { type: 'search', class: 'kdar-scent__search', placeholder: L.search, 'aria-labelledby': 'kdar-scent-q', autocomplete: 'off' } );
				var matches = el( 'div', { class: 'kdar-scent__matches' } );
				search.addEventListener( 'input', function () {
					var term = search.value.trim().toLowerCase();
					matches.textContent = '';
					if ( term.length < 2 ) {
						return;
					}
					var found = q.options.filter( function ( o ) {
						return chosen.indexOf( o.id ) === -1 && o.text.toLowerCase().indexOf( term ) !== -1;
					} );
					if ( ! found.length && single ) {
						matches.appendChild( el( 'p', { class: 'kdar-scent__hint', role: 'status', text: L.notStocked } ) );
					}
					found.slice( 0, 8 ).forEach( function ( o ) {
						matches.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__chip', text: o.text, onclick: function () {
							chosen.push( o.id );
							setAnswer( q.id, single ? o.id : chosen.slice() );
							focusNext = { search: true };
							render();
						} } ) );
					} );
				} );
				box.appendChild( search );
				box.appendChild( matches );
			}
		}
		return box;
	}

	// ---- requests ----
	function submitQuestions( more ) {
		if ( ! more ) {
			state.shown.questions = [];
		}
		var request = { mode: 'questions', quiz_mode: state.mode, answers: state.answers, shown: state.shown.questions.slice() };
		send( 'questions', request );
	}

	function onChat( e ) {
		e.preventDefault();
		var message = input.value.trim();
		if ( ! message || busy ) {
			return;
		}
		var request = { mode: 'chat', message: message, previous: state.chat.slice( -3 ), shown: [] };
		// The box is cleared and the message joins the conversation only once it is answered: after an error the
		// shopper retries with one press.
		send( 'chat', request, false, function () {
			state.shown.chat = [];
			state.chat = state.chat.concat( [ message ] ).slice( -3 );
			if ( input.value.trim() === message ) {
				input.value = '';
			}
		} );
	}

	function send( kind, request, resume, answered ) {
		if ( busy ) {
			return;
		}
		busy = true;
		var mine = ++view;
		errbox.textContent = '';
		live.textContent = L.loading;
		api( 'match', { method: 'POST', body: JSON.stringify( request ) } ).then( function ( body ) {
			if ( mine !== view ) {
				return; // the shopper moved on while this was on its way
			}
			busy = false;
			if ( answered ) {
				answered();
			}
			( body.products || [] ).forEach( function ( p ) {
				if ( state.shown[ kind ].indexOf( p.sku ) === -1 ) {
					state.shown[ kind ].push( p.sku );
				}
			} );
			state.last = { kind: kind, request: request, body: body };
			save();
			render();
		} ).catch( function ( err ) {
			if ( mine !== view ) {
				return;
			}
			busy = false;
			moreAsked = false;
			showError( err );
			if ( resume ) {
				render();
			}
		} );
	}

	function showError( err ) {
		errbox.textContent = err && err.status === 429 ? L.busy : L.error;
	}

	// ---- results / follow-up question ----
	function renderLast() {
		var body = state.last.body || {};
		stage.textContent = '';
		if ( body.ask ) {
			var ask = el( 'section', { class: 'kdar-scent__ask' }, [ el( 'p', { class: 'kdar-scent__ask-text', text: body.ask } ) ] );
			var chips = el( 'div', { class: 'kdar-scent__chips' } );
			( body.suggestions || [] ).forEach( function ( s ) {
				chips.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__chip', text: s, onclick: function () {
					input.value = s;
					form.requestSubmit ? form.requestSubmit() : onChat( new Event( 'submit' ) );
				} } ) );
			} );
			ask.appendChild( chips );
			ask.appendChild( tools() );
			stage.appendChild( ask );
			live.textContent = body.ask;
			return;
		}
		var wrap = el( 'section', { class: 'kdar-scent__results', 'aria-labelledby': 'kdar-scent-results' } );
		wrap.appendChild( el( 'h2', { id: 'kdar-scent-results', class: 'kdar-scent__q', text: L.resultsTitle } ) );
		wrap.appendChild( summary( state.last ) );
		wrap.appendChild( tools() );
		var list = el( 'ol', { class: 'kdar-scent__list' } ); // ranked: the first suits best
		( body.products || [] ).forEach( function ( p, i ) {
			var item = card( p );
			// The first pick is drawn large near the top: no lazy loading for its photo.
			var img = i === 0 ? item.querySelector( 'img' ) : null;
			if ( img ) {
				img.setAttribute( 'loading', 'eager' );
				img.setAttribute( 'fetchpriority', 'high' );
			}
			list.appendChild( item );
		} );
		wrap.appendChild( list );
		if ( body.note && L[ body.note ] ) {
			wrap.appendChild( el( 'p', { class: 'kdar-scent__note', text: L[ body.note ] } ) );
		}
		if ( body.can_request_more ) {
			wrap.appendChild( el( 'div', { class: 'kdar-scent__more' }, [ el( 'button', { type: 'button', class: 'kdar-scent__btn', text: L.more, onclick: showMore } ) ] ) );
		}
		stage.appendChild( wrap );
		live.textContent = body.products && body.products.length ? ( moreAsked ? L.moreShown : L.resultsTitle ) : ( L[ body.note ] || '' );
		// "Show me others" rebuilds the list and its own button goes away: focus moves to the new results' heading,
		// so keyboard and screen reader users are not dropped at the top of the page.
		if ( moreAsked ) {
			moreAsked = false;
			var head = document.getElementById( 'kdar-scent-results' );
			if ( head ) {
				head.setAttribute( 'tabindex', '-1' );
				head.focus( { preventScroll: false } );
			}
		}
	}

	// "Based on: …": the message, or the answers in question order (options by name; the strength slider by its end
	// label when clearly low or high; disliked notes as "no …").
	function summary( last ) {
		var line = el( 'p', { class: 'kdar-scent__summary' } );
		var req = last.request || {};
		if ( last.kind === 'chat' ) {
			line.textContent = fmt( L.basedOn, '\u201c' + req.message + '\u201d' );
			return line;
		}
		var answers = req.answers || {};
		getQuestions( req.quiz_mode ).then( function ( all ) {
			var parts = [];
			activeQuestions( all, answers, req.quiz_mode ).forEach( function ( q ) {
				var a = answers[ q.id ];
				if ( ! a || a.state !== 'answered' ) {
					return;
				}
				if ( q.type === 'slider' ) {
					if ( q.id === 'Q-0015' && q.ends ) {
						parts.push( a.value <= 33 ? q.ends[ 0 ] : ( a.value >= 67 ? q.ends[ 1 ] : '' ) );
					}
					return;
				}
				var names = {};
				( q.options || [] ).forEach( function ( o ) {
					names[ o.id ] = o.text;
				} );
				( Array.isArray( a.value ) ? a.value : [ a.value ] ).forEach( function ( v ) {
					if ( names[ v ] ) {
						parts.push( q.id === 'Q-0023' ? fmt( L.without, names[ v ] ) : names[ v ] );
					}
				} );
			} );
			parts = parts.filter( Boolean );
			if ( parts.length ) {
				line.textContent = fmt( L.basedOn, parts.join( ' \u00b7 ' ) );
			}
		} ).catch( function () {} );
		return line;
	}

	function showMore() {
		var kind = state.last.kind;
		var request = Object.assign( {}, state.last.request, { shown: state.shown[ kind ].slice() } );
		moreAsked = true;
		send( kind, request );
	}

	function tools() {
		return el( 'div', { class: 'kdar-scent__tools' }, [
			el( 'button', { type: 'button', class: 'kdar-scent__link', text: L.change, onclick: function () {
				state.last = null;
				state.step = 0;
				save();
				render();
			} } ),
			el( 'button', { type: 'button', class: 'kdar-scent__link', text: L.startOver, onclick: function () {
				var mode = state.mode;
				state = fresh();
				state.mode = mode;
				try {
					sessionStorage.removeItem( KEY );
				} catch ( e ) {}
				live.textContent = '';
				render();
			} } ),
		] );
	}

	function card( p ) {
		var media = el( 'a', { class: 'kdar-scent__media', href: p.url, tabindex: '-1', 'aria-hidden': 'true' } );
		if ( p.image_html ) {
			media.innerHTML = p.image_html;
		} else {
			media.appendChild( el( 'span', { class: 'kdar-scent__art' } ) );
		}
		var add = el( 'button', { type: 'button', class: 'kdar-scent__btn kdar-scent__add', text: L.addToBag, 'aria-label': L.addToBag + ': ' + p.name, onclick: function () {
			addToBag( p, add );
		} } );
		var rate = el( 'button', { type: 'button', class: 'kdar-scent__link kdar-scent__rate', text: L.rate, 'aria-label': L.rate + ': ' + p.name, onclick: function () {
			startRating( p, rate );
		} } );
		return el( 'li', { class: 'kdar-scent__result', 'data-sku': p.sku }, [
			media,
			el( 'div', { class: 'kdar-scent__body' }, [
				el( 'a', { class: 'kdar-scent__name', href: p.url, text: p.name } ),
				p.notes && p.notes.length ? el( 'p', { class: 'kdar-scent__notes', text: p.notes.join( ' · ' ) } ) : null,
				p.reason ? el( 'p', { class: 'kdar-scent__reason', text: p.reason } ) : null,
				el( 'p', { class: 'kdar-scent__price', html: p.price_html } ),
				add,
				rate,
			] ),
		] );
	}

	// ---- Add to Bag through the WooCommerce Store API, then let the mini-cart refresh and open ----
	var storeNonce = null;
	function storeFetch( path, opts ) {
		var headers = { 'Content-Type': 'application/json' };
		if ( storeNonce ) {
			headers.Nonce = storeNonce;
		}
		return fetch( cfg.store + path, Object.assign( { credentials: 'same-origin', headers: headers }, opts || {} ) ).then( function ( res ) {
			storeNonce = res.headers.get( 'Nonce' ) || storeNonce;
			return res;
		} );
	}
	function addToBag( p, button ) {
		button.disabled = true;
		var ready = storeNonce ? Promise.resolve() : storeFetch( 'cart', { method: 'GET' } );
		ready.then( function () {
			return storeFetch( 'cart/add-item', { method: 'POST', body: JSON.stringify( { id: p.id, quantity: 1 } ) } );
		} ).then( function ( res ) {
			if ( ! res.ok ) {
				throw new Error( 'cart' );
			}
			live.textContent = L.added;
			document.body.dispatchEvent( new Event( 'wc-blocks_added_to_cart', { bubbles: true, cancelable: true } ) );
			setTimeout( function () {
				var drawer = document.querySelector( '.wc-block-mini-cart__drawer' );
				var open = drawer && drawer.getAttribute( 'aria-hidden' ) !== 'true' && drawer.getClientRects().length;
				var btn = document.querySelector( '.wc-block-mini-cart__button' );
				if ( ! open && btn ) {
					btn.click();
				}
			}, 400 );
		} ).catch( function () {
			errbox.textContent = L.error;
		} ).then( function () {
			button.disabled = false;
		} );
	}

	// ---- Rate this: logged-in accounts only (1-5 stars + optional comment); logged out goes to My account and back ----
	var restNonce = null;
	function nonce() {
		if ( restNonce ) {
			return Promise.resolve( restNonce );
		}
		return fetch( cfg.ajax + '?action=rest-nonce', { credentials: 'same-origin' } ).then( function ( res ) {
			return res.ok ? res.text() : '0';
		} ).then( function ( text ) {
			text = ( text || '' ).trim();
			restNonce = /^[a-f0-9]{6,}$/i.test( text ) ? text : null;
			return restNonce;
		} );
	}
	function startRating( p, opener ) {
		nonce().then( function ( n ) {
			if ( ! n ) {
				save(); // the results come back after login (resume)
				window.location.href = cfg.account;
				return;
			}
			return fetch( cfg.rest + 'rating?sku=' + encodeURIComponent( p.sku ), { credentials: 'same-origin', headers: { 'X-WP-Nonce': n } } ).then( function ( res ) {
				if ( ! res.ok ) {
					throw new Error( 'rating' );
				}
				return res.json();
			} ).then( function ( mine ) {
				openDialog( p, opener, mine );
			} );
		} ).catch( showError );
	}
	function openDialog( p, opener, mine ) {
		var titleId = 'kdar-scent-rate-title';
		var errorLine = el( 'p', { class: 'kdar-scent__error', role: 'alert' } );
		var radios = [];
		var group = el( 'fieldset', { class: 'kdar-scent__stars' }, [ el( 'legend', { text: L.stars } ) ] );
		for ( var i = 1; i <= 5; i++ ) {
			var id = 'kdar-scent-star-' + i;
			var radio = el( 'input', { type: 'radio', name: 'kdar-scent-stars', id: id, value: String( i ), checked: mine && mine.stars === i } );
			radios.push( radio );
			group.appendChild( el( 'label', { for: id, class: 'kdar-scent__star' }, [ radio, el( 'span', { text: i === 1 ? L.star1 : fmt( L.starN, i ) } ) ] ) );
		}
		var comment = el( 'textarea', { id: 'kdar-scent-comment', maxlength: '1000', rows: '3' } );
		comment.value = mine && mine.comment ? mine.comment : '';
		var saveBtn = el( 'button', { type: 'submit', class: 'kdar-scent__btn', text: L.save } );
		var cancel = el( 'button', { type: 'button', class: 'kdar-scent__link', text: L.cancel } );
		var formEl = el( 'form', { class: 'kdar-scent__rate-form' }, [
			el( 'h2', { id: titleId, class: 'kdar-scent__q', text: fmt( L.rateTitle, p.name ) } ),
			group,
			el( 'label', { for: 'kdar-scent-comment', class: 'kdar-scent__chat-label', text: L.comment } ),
			comment,
			errorLine,
			el( 'div', { class: 'kdar-scent__actions' }, [ cancel, saveBtn ] ),
		] );
		var dialog = el( 'div', { class: 'kdar-scent__dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId }, [ formEl ] );
		var backdrop = el( 'div', { class: 'kdar-scent__backdrop' }, [ dialog ] );
		function close() {
			backdrop.remove();
			document.removeEventListener( 'keydown', onKey, true );
			if ( opener && document.contains( opener ) ) {
				opener.focus();
			}
		}
		function onKey( e ) {
			if ( e.key === 'Escape' ) {
				e.preventDefault();
				close();
			} else if ( e.key === 'Tab' ) {
				var items = Array.prototype.filter.call( dialog.querySelectorAll( 'input, textarea, button' ), function ( n ) {
					return ! n.disabled && ( n.type !== 'radio' || n.checked || ! dialog.querySelector( 'input[type=radio]:checked' ) && n === radios[ 0 ] );
				} );
				var firstItem = items[ 0 ];
				var lastItem = items[ items.length - 1 ];
				if ( e.shiftKey && document.activeElement === firstItem ) {
					e.preventDefault();
					lastItem.focus();
				} else if ( ! e.shiftKey && document.activeElement === lastItem ) {
					e.preventDefault();
					firstItem.focus();
				} else if ( ! dialog.contains( document.activeElement ) ) {
					e.preventDefault();
					firstItem.focus();
				}
			}
		}
		cancel.addEventListener( 'click', close );
		backdrop.addEventListener( 'click', function ( e ) {
			if ( e.target === backdrop ) {
				close();
			}
		} );
		formEl.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
			var picked = radios.filter( function ( r ) {
				return r.checked;
			} )[ 0 ];
			if ( ! picked ) {
				errorLine.textContent = L.pickStars;
				return;
			}
			saveBtn.disabled = true;
			fetch( cfg.rest + 'rating', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': restNonce }, body: JSON.stringify( { sku: p.sku, stars: parseInt( picked.value, 10 ), comment: comment.value } ) } ).then( function ( res ) {
				if ( ! res.ok ) {
					throw new Error( 'rating' );
				}
				close();
				live.textContent = L.saved;
			} ).catch( function () {
				saveBtn.disabled = false;
				errorLine.textContent = L.error;
			} );
		} );
		document.addEventListener( 'keydown', onKey, true );
		document.body.appendChild( backdrop );
		( radios.filter( function ( r ) {
			return r.checked;
		} )[ 0 ] || radios[ 0 ] ).focus();
	}

	// ---- start: resume a stored result by asking again (stock may have changed), else the question card ----
	state = load();
	if ( state.last && state.last.request ) {
		var again = state.last;
		state.last = null;
		renderModes();
		send( again.kind, again.request, true );
	} else {
		render();
	}
}() );
