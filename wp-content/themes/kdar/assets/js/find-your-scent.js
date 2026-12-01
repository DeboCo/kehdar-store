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
	root.appendChild( modes );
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
				'aria-pressed': String( state.mode === m ),
				text: m === 'quick' ? L.quick : L.complete,
				onclick: function () {
					if ( state.mode !== m ) {
						state.mode = m;
						state.last = null;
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
		renderModes();
		if ( state.last ) {
			renderLast();
			return;
		}
		getQuestions( state.mode ).then( renderQuestion ).catch( showError );
	}

	function renderQuestion( list ) {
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
		card.appendChild( el( 'h2', { id: 'kdar-scent-q', class: 'kdar-scent__q', text: q.text } ) );
		card.appendChild( control( q ) );
		var actions = el( 'div', { class: 'kdar-scent__actions' } );
		if ( state.step > 0 ) {
			actions.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__link', text: L.back, onclick: function () {
				state.step--;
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
	}

	function advance( list ) {
		save();
		if ( state.step >= list.length - 1 ) {
			submitQuestions( false );
			return;
		}
		state.step++;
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
			var chips = el( 'div', { class: 'kdar-scent__chips' } );
			q.options.forEach( function ( o ) {
				var on = multi ? picked.indexOf( o.id ) !== -1 : picked === o.id;
				chips.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__chip', 'aria-pressed': String( on ), text: o.text, onclick: function () {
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
					render();
				} } ) );
			} );
			box.appendChild( chips );
		} else if ( q.type === 'slider' ) {
			var id = 'kdar-scent-slider-' + q.id;
			var range = el( 'input', { type: 'range', id: id, min: '0', max: '100', step: '5', value: String( current === null ? 50 : current ), 'aria-labelledby': 'kdar-scent-q', class: 'kdar-scent__range', oninput: function () {
				setAnswer( q.id, parseInt( range.value, 10 ) );
			} } );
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
			var picks = el( 'div', { class: 'kdar-scent__chips' } );
			chosen.forEach( function ( v ) {
				picks.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__chip', 'aria-pressed': 'true', 'aria-label': fmt( L.remove, byId[ v ] || v ), text: ( byId[ v ] || v ) + ' ×', onclick: function () {
					chosen.splice( chosen.indexOf( v ), 1 );
					setAnswer( q.id, single ? null : chosen.slice() );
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
					q.options.filter( function ( o ) {
						return chosen.indexOf( o.id ) === -1 && o.text.toLowerCase().indexOf( term ) !== -1;
					} ).slice( 0, 8 ).forEach( function ( o ) {
						matches.appendChild( el( 'button', { type: 'button', class: 'kdar-scent__chip', text: o.text, onclick: function () {
							chosen.push( o.id );
							setAnswer( q.id, single ? o.id : chosen.slice() );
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
		if ( ! message ) {
			return;
		}
		state.shown.chat = [];
		var request = { mode: 'chat', message: message, previous: state.chat.slice( -3 ), shown: [] };
		state.chat = state.chat.concat( [ message ] ).slice( -3 );
		input.value = '';
		send( 'chat', request );
	}

	function send( kind, request, resume ) {
		if ( busy ) {
			return;
		}
		busy = true;
		errbox.textContent = '';
		live.textContent = L.loading;
		api( 'match', { method: 'POST', body: JSON.stringify( request ) } ).then( function ( body ) {
			busy = false;
			if ( ! resume ) {
				( body.products || [] ).forEach( function ( p ) {
					state.shown[ kind ].push( p.sku );
				} );
			}
			state.last = { kind: kind, request: request, body: body };
			save();
			render();
		} ).catch( function ( err ) {
			busy = false;
			showError( err );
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
		wrap.appendChild( tools() );
		var list = el( 'ul', { class: 'kdar-scent__list' } );
		( body.products || [] ).forEach( function ( p ) {
			list.appendChild( card( p ) );
		} );
		wrap.appendChild( list );
		if ( body.note && L[ body.note ] ) {
			wrap.appendChild( el( 'p', { class: 'kdar-scent__note', text: L[ body.note ] } ) );
		}
		if ( body.can_request_more ) {
			wrap.appendChild( el( 'div', { class: 'kdar-scent__more' }, [ el( 'button', { type: 'button', class: 'kdar-scent__btn', text: L.more, onclick: showMore } ) ] ) );
		}
		stage.appendChild( wrap );
		live.textContent = body.products && body.products.length ? L.resultsTitle : ( L[ body.note ] || '' );
	}

	function showMore() {
		var kind = state.last.kind;
		var request = Object.assign( {}, state.last.request, { shown: state.shown[ kind ].slice() } );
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
		return el( 'li', { class: 'kdar-scent__result' }, [
			media,
			el( 'div', { class: 'kdar-scent__body' }, [
				el( 'a', { class: 'kdar-scent__name', href: p.url, text: p.name } ),
				p.notes && p.notes.length ? el( 'p', { class: 'kdar-scent__notes', text: p.notes.join( ' · ' ) } ) : null,
				p.reason ? el( 'p', { class: 'kdar-scent__reason', text: p.reason } ) : null,
				el( 'p', { class: 'kdar-scent__price', html: p.price_html } ),
				add,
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
