/**
 * @file plugins/generic/quickFileUpload/js/quickFileUpload.js
 *
 * Copyright (c) 2026 OJSBR (https://ojsbr.com)
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * The "Upload File" window of the workflow in one step. The wizard of the core
 * (FileUploadWizardHandler) asks the editor to press "Continue" after the upload,
 * "Continue" after the details and "Complete". Each of those presses is made here,
 * on the wizard's own continue button, as soon as the step is ready.
 *
 * Nothing of the core is replaced: the script listens, on the wizard, to the events
 * the wizard already has (the jQuery UI "tabsload" of each step and the
 * "fileUploaded" of the upload form) and clicks the button. Nothing is pressed when there is something
 * to decide:
 * - the core asks whether the uploaded file is a revision of another one;
 * - the details step has more than the file name (artwork, supplementary
 *   metadata or dependent files, such as the images of an HTML galley);
 * - the editor ticked "Review the details before completing" (kept in the browser).
 * A validation error leaves the wizard on its step, as without the plugin.
 */
(function($) {
	'use strict';

	if (!$ || window.quickFileUploadLoaded) {
		return;
	}
	window.quickFileUploadLoaded = true;

	var config = window.quickFileUpload || {i18n: {}},
		WIZARD = '[id^="fileUploadWizard"]',
		STORAGE_KEY = 'quickFileUpload.reviewDetails',
		// Fields of the details step that mean there is more to fill than the name.
		DETAILS_FIELDS = '[name^="artworkCaption"], [name^="artworkCredit"], ' +
			'[name^="description"], [name^="creator"], #dependentFilesGridDiv',
		WAIT_STEP_MS = 100,
		WAIT_TRIES = 1200;

	/** @return {boolean} Whether the editor wants to go through the steps. */
	function reviewWanted() {
		try {
			return window.localStorage.getItem(STORAGE_KEY) === '1';
		} catch (e) {
			return false;
		}
	}

	/** @param {boolean} value Remember the choice of the editor in this browser. */
	function setReviewWanted(value) {
		try {
			if (value) {
				window.localStorage.setItem(STORAGE_KEY, '1');
			} else {
				window.localStorage.removeItem(STORAGE_KEY);
			}
		} catch (e) {
			// Storage unavailable: the choice lasts for this window only.
		}
	}

	/**
	 * @param {jQueryObject} $wizard The wizard.
	 * @return {number} The index of the step on screen.
	 */
	function currentStep($wizard) {
		try {
			return $wizard.tabs('option', 'active');
		} catch (e) {
			return -1;
		}
	}

	/**
	 * Press the continue button of the wizard once it is enabled, if the wizard is
	 * still on the given step and nothing calls for the editor.
	 * @param {jQueryObject} $wizard The wizard.
	 * @param {number} step Index of the step the press belongs to.
	 */
	function press($wizard, step) {
		var tries = 0;

		function attempt() {
			var $button;
			if (!$.contains(document.documentElement, $wizard[0]) ||
					currentStep($wizard) !== step || reviewWanted()) {
				return;
			}
			if (step === 0 && $wizard.find('#uploadConfirmationForm').length) {
				return;
			}
			$button = $wizard.parent().find('#continueButton').first();
			if ($button.length && !$button.is(':disabled')) {
				$button.trigger('click');
				return;
			}
			if (++tries < WAIT_TRIES) {
				window.setTimeout(attempt, WAIT_STEP_MS);
			}
		}

		window.setTimeout(attempt, WAIT_STEP_MS);
	}

	/**
	 * The box that keeps the wizard step by step, below the upload form.
	 * @param {jQueryObject} $panel The panel of the upload step.
	 */
	function addOption($panel) {
		var $box;
		if (!$panel.length || $panel.find('.quickFileUpload__review').length) {
			return;
		}
		$box = $('<input type="checkbox">').prop('checked', reviewWanted())
			.on('change', function() {
				setReviewWanted($(this).is(':checked'));
			});
		$panel.append($('<label class="quickFileUpload__review"></label>')
			.append($box)
			.append($('<span></span>').text(config.i18n.reviewDetails || '')));
	}

	/**
	 * Listen to the events of a wizard. The handlers of the core stop every event at
	 * the wizard (nothing bubbles out of it), so the listeners go on the wizard itself,
	 * after the ones of the core.
	 * @param {HTMLElement} element The wizard.
	 */
	function attach(element) {
		var $wizard = $(element);
		if ($wizard.data('quickFileUpload')) {
			return;
		}
		$wizard.data('quickFileUpload', true);

		// A step of the wizard finished loading.
		$wizard.on('tabsload', function(event, ui) {
			var index, $panel;
			if (event.target !== element || !ui || !ui.tab) {
				return;
			}
			index = $(ui.tab).index();
			$panel = $(ui.panel);
			if (index === 0) {
				addOption($panel);
			} else if (index === 1) {
				if (!$panel.find(DETAILS_FIELDS).length) {
					press($wizard, 1);
				}
			} else if (index === 2) {
				press($wizard, 2);
			}
		});

		// The file of the first step is on the server.
		$wizard.on('fileUploaded', function() {
			press($wizard, 0);
		});
	}

	/**
	 * @param {Node} node A node added to the page.
	 */
	function scan(node) {
		if (node.nodeType !== 1) {
			return;
		}
		if ($(node).is(WIZARD)) {
			attach(/** @type {HTMLElement} */ (node));
		}
		$(node).find(WIZARD).each(function() {
			attach(this);
		});
	}

	// The wizard comes in a modal loaded after the page. Its first step is loaded by
	// a request of its own, so listening when the wizard enters the page is in time.
	if (window.MutationObserver) {
		new window.MutationObserver(function(mutations) {
			var i, j;
			for (i = 0; i < mutations.length; i++) {
				for (j = 0; j < mutations[i].addedNodes.length; j++) {
					scan(mutations[i].addedNodes[j]);
				}
			}
		}).observe(document.documentElement, {childList: true, subtree: true});
	}
	$(function() {
		$(WIZARD).each(function() {
			attach(this);
		});
	});
}(window.jQuery));
