/* K.DAR home: the K.INTELLIGENCE preview card (patterns/home-kintelligence.php). Picking an answer starts the real
   advisor with that answer saved, so Find Your Scent opens on the next question. The state is the advisor's own
   sessionStorage format ('kdar-scent-v1', see find-your-scent.js fresh()); if storage is blocked the link still goes
   to the advisor, which then starts at question 1. */
( function () {
	'use strict';

	var card = document.querySelector( '[data-kdar-ki]' );
	if ( ! card ) {
		return;
	}
	var qid = card.getAttribute( 'data-question' );
	card.addEventListener( 'click', function ( e ) {
		var link = e.target.closest( 'a[data-answer]' );
		if ( ! link || ! qid ) {
			return;
		}
		var answers = {};
		answers[ qid ] = { state: 'answered', value: link.getAttribute( 'data-answer' ) };
		try {
			sessionStorage.setItem( 'kdar-scent-v1', JSON.stringify( { v: 1, mode: 'quick', answers: answers, step: 1, shown: { questions: [], chat: [] }, chat: [], last: null } ) );
		} catch ( err ) {}
	} );
}() );
