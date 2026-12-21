/**
 * @file cypress/tests/functional/QuickFileUpload.cy.js
 *
 * Copyright (c) 2026 OJSBR (https://ojsbr.com)
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * Functional tests of "Quick file upload": the upload wizard of the workflow,
 * opened from its own address as the workflow opens it, finishes by itself after
 * the upload (the file is in the submission and the wizard asks to close); with
 * the box "Review the details" ticked it stays on its first step; a new galley
 * (OJS) comes with the language of the submission selected.
 *
 * Parameters (--env): contextPath, adminUser, adminPassword (captcha on login
 * must be off for the run). The defaults match the data set of PKP's continuous
 * integration. The first test enables the plugin when it is off.
 */

describe('Quick File Upload plugin', function() {
	const contextPath = Cypress.env('contextPath') || 'publicknowledge';
	const adminUser = Cypress.env('adminUser') || 'admin';
	const adminPassword = Cypress.env('adminPassword') || 'admin';
	const row = 'quickfileuploadplugin';
	const fileName = 'quick-file-upload-' + Date.now() + '.pdf';

	const pageUrl = (path) => '/index.php/' + contextPath + (path ? '/' + path : '');

	const waitJQuery = () => cy.window({timeout: 60000}).should((win) => {
		expect(win.jQuery && win.jQuery.active, 'pending jQuery requests').to.eq(0);
	});

	const request = (options) => cy.window({log: false}).then((win) => cy.request(Object.assign(
		{timeout: 90000},
		typeof options === 'string' ? {url: options} : options,
		{headers: Object.assign({'User-Agent': win.navigator.userAgent}, (typeof options === 'string' ? {} : options.headers) || {})}
	)));

	const login = (username, password) => {
		cy.clearCookies();
		request(pageUrl('login')).then((response) => {
			const token = /name="csrfToken" value="([^"]+)"/.exec(response.body)[1];
			const action = /<form[^>]*id="login"[^>]*action="([^"]+)"/.exec(response.body)[1];
			request({method: 'POST', url: action, form: true, body: {csrfToken: token, username: username, password: password}, log: false});
		});
		cy.visit(pageUrl('submissions') + '?reload=' + Date.now());
		cy.get('body').then(($body) => {
			if ($body.find('form#login').length) {
				cy.get('form#login input[name="username"]').type(username, {delay: 0});
				cy.get('form#login input[name="password"]').type(password, {delay: 0, log: false});
				cy.get('form#login').submit();
				cy.get('form#login', {timeout: 30000}).should('not.exist');
			}
		});
	};

	const componentUrl = (path) => '/index.php/' + contextPath + '/$$$call$$$/' + path;

	// A submission with a file list of the workflow that uses the wizard: production ready
	// files of a submission in production, or else copyedited files of one in copyediting.
	const findSubmission = () => cy.window().then((win) => {
		const tries = [{stage: 5, fileStage: 11}, {stage: 4, fileStage: 9}];
		const next = (i) => {
			expect(i, 'a submission in production or copyediting').to.be.lessThan(tries.length);
			return cy.wrap(win.fetch(pageUrl('api/v1/submissions') + '?status=1&count=1&stageIds=' + tries[i].stage)
				.then((r) => r.json()), {timeout: 60000}).then((json) => (json.items && json.items.length
					? Object.assign({submission: json.items[0]}, tries[i]) : next(i + 1)));
		};
		return next(0);
	});

	// Opens the wizard in the page from the address the workflow opens it with.
	const openWizard = (target) => cy.window().then((win) => cy.wrap(win.fetch(componentUrl('wizard/file-upload/file-upload-wizard/start-wizard')
		+ '?submissionId=' + target.submission.id + '&stageId=' + target.stage + '&fileStage=' + target.fileStage)
		.then((r) => r.json()), {timeout: 60000}).then((json) => {
		expect(json.status, 'wizard loaded').to.eq(true);
		win.qfuTest = {closed: false};
		win.jQuery('<div id="qfuTest"></div>').appendTo('body').html(json.content);
		const $wizard = win.jQuery('#qfuTest [id^="fileUploadWizard"]');
		expect($wizard.length, 'wizard in the page').to.eq(1);
		$wizard.on('wizardClose', () => {
			win.qfuTest.closed = true;
		});
		$wizard.on('fileUploaded', () => {
			win.qfuTest.uploaded = Date.now();
		});
		win.qfuTest.opened = Date.now();
	}));

	const upload = () => {
		cy.get('#qfuTest .quickFileUpload__review', {timeout: 60000}).should('exist');
		cy.window().then((win) => {
			const $genre = win.jQuery('#qfuTest select[name="genreId"]');
			if ($genre.length) {
				$genre.val($genre.find('option[value!=""]').first().val()).trigger('change');
			}
		});
		cy.get('#qfuTest [id^="plupload"]').should('exist').then(($el) => {
			cy.window().then((win) => {
				win.jQuery.pkp.classes.Handler.getHandler(win.jQuery($el[0])).pluploader
					.addFile(new win.File(['%PDF-1.4\n% quickFileUpload\n'], fileName, {type: 'application/pdf'}));
			});
		});
	};

	const filesOf = (target) => cy.window().then((win) => cy.wrap(win.fetch(pageUrl('api/v1/submissions/' + target.submission.id + '/files')
		+ '?fileStages=' + target.fileStage).then((r) => r.text()), {timeout: 60000}));

	it('Enables the plugin', function() {
		login(adminUser, adminPassword);
		cy.visit(pageUrl('management/settings/website') + '?reload=' + Date.now() + '#plugins');
		cy.get('button[id="plugins-button"]', {timeout: 60000}).click();
		waitJQuery();
		cy.get('input[id^="select-cell-' + row + '-enabled"]', {timeout: 30000}).then(($checkbox) => {
			if (!$checkbox.is(':checked')) {
				cy.wrap($checkbox).click();
				waitJQuery();
			}
		});
		cy.get('input[id^="select-cell-' + row + '-enabled"]').should('be.checked');
	});

	it('Finishes the upload wizard by itself', function() {
		login(adminUser, adminPassword);
		cy.visit(pageUrl('dashboard/editorial') + '?reload=' + Date.now());
		cy.window().its('quickFileUploadLoaded', {timeout: 60000}).should('eq', true);
		cy.window().then((win) => win.localStorage.removeItem('quickFileUpload.reviewDetails'));
		findSubmission().then((target) => {
			openWizard(target);
			upload();
			cy.window().then((win) => {
				cy.log('step after the upload: ' + win.jQuery('#qfuTest [id^="fileUploadWizard"]').tabs('option', 'active'));
			});
			cy.wait(20000);
			cy.window().then((win) => {
				cy.log('after 20 s: ' + JSON.stringify(win.qfuTest) + ' step=' + win.jQuery('#qfuTest [id^="fileUploadWizard"]').tabs('option', 'active')
					+ ' continue disabled=' + win.jQuery('#qfuTest #continueButton').is(':disabled') + ' review=' + win.localStorage.getItem('quickFileUpload.reviewDetails')
					+ ' buttons=' + win.jQuery('#qfuTest #continueButton').length + ' text=' + win.jQuery('#qfuTest').text().replace(/\s+/g, ' ').slice(0, 300));
			});
			cy.window().its('qfuTest.closed', {timeout: 90000}).should('eq', true);
			cy.window().then((win) => {
				expect(win.jQuery('#qfuTest [id^="fileUploadWizard"]').tabs('option', 'active'), 'last step').to.eq(2);
			});
			filesOf(target).should('include', fileName);
		});
	});

	it('Keeps the steps when the box is ticked', function() {
		login(adminUser, adminPassword);
		cy.visit(pageUrl('dashboard/editorial') + '?reload=' + Date.now());
		cy.window().its('quickFileUploadLoaded', {timeout: 60000}).should('eq', true);
		findSubmission().then((target) => {
			openWizard(target);
			cy.get('#qfuTest .quickFileUpload__review input', {timeout: 60000}).check();
			upload();
			cy.get('#qfuTest #continueButton', {timeout: 60000}).should('not.be.disabled');
			cy.wait(3000);
			cy.window().then((win) => {
				expect(win.jQuery('#qfuTest [id^="fileUploadWizard"]').tabs('option', 'active'), 'first step').to.eq(0);
				expect(win.qfuTest.closed).to.eq(false);
				win.localStorage.removeItem('quickFileUpload.reviewDetails');
			});
			// Cancel: the core deletes the uploaded file.
			cy.get('#qfuTest').parent().find('#cancelButton').first().click();
		});
	});

	it('Selects the language of the submission in a new galley (OJS)', function() {
		login(adminUser, adminPassword);
		cy.visit(pageUrl('dashboard/editorial') + '?reload=' + Date.now());
		findSubmission().then((target) => {
			cy.window().then((win) => cy.wrap(win.fetch(componentUrl('grid/article-galleys/article-galley-grid/add-galley')
				+ '?submissionId=' + target.submission.id + '&publicationId=' + target.submission.currentPublicationId)
				.then((r) => (r.ok ? r.json() : {})), {timeout: 60000}).then((json) => {
				if (!json.content || json.content.indexOf('articleGalleyForm') === -1) {
					cy.log('No galley form in this application (OMP).');
					return;
				}
				const selected = win.jQuery('<div>').html(json.content).find('select[name="locale"] option:selected').val();
				expect(selected).to.eq(target.submission.locale);
			}));
		});
	});
});
