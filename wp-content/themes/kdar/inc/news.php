<?php
/**
 * K.DAR news (owner 2026-12-13, spec 2026-12-13-footer-signup-design.md).
 *
 * Sign up is a K.DAR account on My account: email, password, an optional phone and an unticked box "Send me news and
 * early access to new launches from K.DAR". The same box sits on Account details. A ticked box marks the account
 * opted in (user meta kdar_news_optin, the date) and hands the contact to Hostinger Reach through the plugin's public
 * action hostinger_reach_submit. Reach confirms a contact only by firing hostinger_reach_contact_submitted; when the
 * plugin is missing, not connected (it then returns quietly) or the send fails, the account stays 'waiting' and is
 * sent when Reach connects (hostinger_reach_site_connected) or by the daily kdar_news_retry.
 * Leaving: the unsubscribe link in every Reach email. Reach can add contacts but not remove them, so unticking on the
 * site only clears the opt-in (a waiting account is then never sent) and records the date in kdar_news_left.
 *
 * @package kdar
 */

/** The box's label, in the site's language. */
function kdar_news_box_label() {
	return kdar_t( 'Send me news and early access to new launches from K.DAR.', 'أرسلوا لي أخبار K.DAR ووصولًا مبكرًا إلى الإصدارات الجديدة.' );
}

/**
 * An Egyptian mobile number in the E.164 form Reach expects ('+201001234567'), or '' when $phone is not one.
 * Spaces, dashes, dots and brackets are ignored; Arabic-Indic digits count; +20, 0020 or 20 may stand for the first 0.
 */
function kdar_news_phone_e164( $phone ) {
	$digits = strtr( (string) $phone, array_combine( preg_split( '//u', '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', -1, PREG_SPLIT_NO_EMPTY ), str_split( '01234567890123456789' ) ) );
	$digits = preg_replace( '/[\s\-.()]/', '', $digits );
	if ( preg_match( '/^(?:\+20|0020|20)?0?(1[0125]\d{8})$/', $digits, $m ) ) {
		return '+20' . $m[1];
	}
	return '';
}

/** Hands one opted-in account to Reach. True (and 'sent') only when Reach confirmed it; otherwise 'waiting'. */
function kdar_news_send( $user_id ) {
	$user = get_userdata( $user_id );
	if ( ! $user || ! get_user_meta( $user_id, 'kdar_news_optin', true ) ) {
		return false;
	}
	$confirmed = false;
	if ( has_action( 'hostinger_reach_submit' ) ) {
		$listen = static function ( $data ) use ( $user, &$confirmed ) {
			if ( is_array( $data ) && isset( $data['email'] ) && strtolower( $data['email'] ) === strtolower( $user->user_email ) ) {
				$confirmed = true;
			}
		};
		add_action( 'hostinger_reach_contact_submitted', $listen );
		$contact = array(
			'email'    => $user->user_email,
			'group'    => 'K.DAR newsletter',
			'metadata' => array( 'plugin' => 'kdar' ),
		);
		$phone = kdar_news_phone_e164( get_user_meta( $user_id, 'billing_phone', true ) );
		if ( '' !== $phone ) {
			$contact['phone'] = $phone;
		}
		do_action( 'hostinger_reach_submit', $contact );
		remove_action( 'hostinger_reach_contact_submitted', $listen );
	}
	update_user_meta( $user_id, 'kdar_news_reach', $confirmed ? 'sent' : 'waiting' );
	return $confirmed;
}

/** Opts an account in (once: the first date is kept) and sends it to Reach. */
function kdar_news_opt_in( $user_id ) {
	if ( get_user_meta( $user_id, 'kdar_news_optin', true ) ) {
		return; // Already opted in: no second contact, the first date stays.
	}
	update_user_meta( $user_id, 'kdar_news_optin', current_time( 'mysql' ) );
	delete_user_meta( $user_id, 'kdar_news_left' );
	kdar_news_send( $user_id );
}

/** Clears an opt-in made on the site. A contact Reach already has stays there (Reach has no remove call). */
function kdar_news_opt_out( $user_id ) {
	if ( ! get_user_meta( $user_id, 'kdar_news_optin', true ) ) {
		return;
	}
	delete_user_meta( $user_id, 'kdar_news_optin' );
	delete_user_meta( $user_id, 'kdar_news_reach' );
	update_user_meta( $user_id, 'kdar_news_left', current_time( 'mysql' ) );
}

/** Sends every waiting account. Returns how many Reach confirmed. */
function kdar_news_send_waiting() {
	$sent = 0;
	$ids  = get_users(
		array(
			'meta_key'   => 'kdar_news_reach', // phpcs:ignore WordPress.DB.SlowDBQuery -- a short list, daily.
			'meta_value' => 'waiting', // phpcs:ignore WordPress.DB.SlowDBQuery
			'fields'     => 'ID',
			'number'     => 500,
		)
	);
	foreach ( $ids as $id ) {
		$sent += kdar_news_send( (int) $id ) ? 1 : 0;
	}
	return $sent;
}
add_action( 'hostinger_reach_site_connected', 'kdar_news_send_waiting' );
add_action( 'kdar_news_retry', 'kdar_news_send_waiting' );
add_action(
	'init',
	function () {
		if ( ! wp_next_scheduled( 'kdar_news_retry' ) ) {
			wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', 'kdar_news_retry' );
		}
	}
);

/** The box (unticked unless $checked), as a WooCommerce form row. */
function kdar_news_box( $checked ) {
	?>
	<p class="woocommerce-form-row form-row kdar-news-box">
		<label for="kdar_news"><input type="checkbox" class="woocommerce-form__input woocommerce-form__input-checkbox" name="kdar_news" id="kdar_news" value="1" <?php checked( $checked ); ?>> <span><?php echo esc_html( kdar_news_box_label() ); ?></span></label>
	</p>
	<?php
}

// Register form: optional phone, then the box. WooCommerce has already checked its nonce when the account is made.
add_action(
	'woocommerce_register_form',
	function () {
		// phpcs:ignore WordPress.Security.NonceVerification -- refilled after a failed attempt, like WooCommerce's own fields.
		$phone = isset( $_POST['billing_phone'] ) ? sanitize_text_field( wp_unslash( $_POST['billing_phone'] ) ) : '';
		?>
	<p class="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
		<label for="reg_billing_phone"><?php echo esc_html( kdar_t( 'Phone (optional)', 'رقم الهاتف (اختياري)' ) ); ?></label>
		<input type="tel" class="woocommerce-Input woocommerce-Input--text input-text" name="billing_phone" id="reg_billing_phone" autocomplete="tel" value="<?php echo esc_attr( $phone ); ?>">
	</p>
		<?php
		kdar_news_box( false );
	}
);
add_action(
	'woocommerce_created_customer',
	function ( $user_id ) {
		// phpcs:disable WordPress.Security.NonceVerification -- WooCommerce verified woocommerce-register-nonce.
		$phone = isset( $_POST['billing_phone'] ) ? sanitize_text_field( wp_unslash( $_POST['billing_phone'] ) ) : '';
		if ( '' !== $phone ) {
			update_user_meta( $user_id, 'billing_phone', $phone );
		}
		if ( ! empty( $_POST['kdar_news'] ) ) {
			kdar_news_opt_in( $user_id );
		}
		// phpcs:enable
	}
);

// Account details: the box, checked from the account, and how to leave.
add_action(
	'woocommerce_edit_account_form',
	function () {
		kdar_news_box( (bool) get_user_meta( get_current_user_id(), 'kdar_news_optin', true ) );
		echo '<p class="kdar-news-leave">' . esc_html( kdar_t( 'To stop the emails, use the unsubscribe link at the bottom of any K.DAR email.', 'لإيقاف الرسائل، استخدم رابط إلغاء الاشتراك في أسفل أي رسالة من K.DAR.' ) ) . '</p>';
	}
);
add_action(
	'woocommerce_save_account_details',
	function ( $user_id ) {
		// phpcs:ignore WordPress.Security.NonceVerification -- WooCommerce verified save-account-details-nonce.
		if ( ! empty( $_POST['kdar_news'] ) ) {
			kdar_news_opt_in( $user_id );
		} else {
			kdar_news_opt_out( $user_id );
		}
	}
);

// Staff see the news status on the user's admin screen.
foreach ( array( 'show_user_profile', 'edit_user_profile' ) as $kdar_hook ) {
	add_action(
		$kdar_hook,
		function ( $user ) {
			$optin = get_user_meta( $user->ID, 'kdar_news_optin', true );
			$rows  = array(
				'Opted in'            => $optin ? $optin : 'no',
				'Reach'               => get_user_meta( $user->ID, 'kdar_news_reach', true ),
				'Phone sent to Reach' => kdar_news_phone_e164( get_user_meta( $user->ID, 'billing_phone', true ) ),
				'Left'                => get_user_meta( $user->ID, 'kdar_news_left', true ),
			);
			echo '<h2>K.DAR news</h2><table class="form-table kdar-news-admin" role="presentation">';
			foreach ( $rows as $label => $value ) {
				echo '<tr><th scope="row">' . esc_html( $label ) . '</th><td>' . esc_html( '' === (string) $value ? '—' : $value ) . '</td></tr>';
			}
			echo '</table>';
		}
	);
}
