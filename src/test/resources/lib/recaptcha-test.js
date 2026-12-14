var t = require('/lib/xp/testing');

var siteConfig = {};
var lastRequest = null;
var responseBody = '{}';

t.mock('/lib/xp/portal', {
    getSiteConfig: function () {
        return siteConfig;
    }
});

t.mock('/lib/http-client', {
    request: function (params) {
        lastRequest = params;
        return {status: 200, body: responseBody};
    }
});

var recaptcha = require('/lib/recaptcha');

exports.testKeysFromSiteConfig = function () {
    siteConfig = {recaptchaSiteKey: 'site-key', recaptchaSecretKey: 'secret-key'};

    t.assertEquals('site-key', recaptcha.getSiteKey());
    t.assertEquals('secret-key', recaptcha.getSecretKey());
};

exports.testKeysDefaultToEmptyString = function () {
    siteConfig = {};

    t.assertEquals('', recaptcha.getSiteKey());
    t.assertEquals('', recaptcha.getSecretKey());
};

exports.testIsConfigured = function () {
    siteConfig = {recaptchaSiteKey: 'site-key', recaptchaSecretKey: 'secret-key'};
    t.assertTrue(recaptcha.isConfigured());

    siteConfig = {recaptchaSiteKey: 'site-key'};
    t.assertFalse(recaptcha.isConfigured());

    siteConfig = {recaptchaSecretKey: 'secret-key'};
    t.assertFalse(recaptcha.isConfigured());

    siteConfig = {};
    t.assertFalse(recaptcha.isConfigured());
};

exports.testVerifyPostsToGoogle = function () {
    siteConfig = {recaptchaSiteKey: 'site-key', recaptchaSecretKey: 'secret-key'};
    responseBody = '{"success":true,"score":0.9,"action":"submit","hostname":"example.com"}';

    var result = recaptcha.verify('user-token');

    t.assertEquals('https://www.google.com/recaptcha/api/siteverify', lastRequest.url);
    t.assertEquals('POST', lastRequest.method);
    t.assertEquals('application/x-www-form-urlencoded', lastRequest.contentType);
    t.assertEquals('secret=secret-key&response=user-token', lastRequest.body);

    t.assertTrue(result.success);
    t.assertEquals(0.9, result.score);
    t.assertEquals('submit', result.action);
};

exports.testVerifyFailure = function () {
    siteConfig = {recaptchaSiteKey: 'site-key', recaptchaSecretKey: 'secret-key'};
    responseBody = '{"success":false,"error-codes":["invalid-input-response"]}';

    var result = recaptcha.verify('bad-token');

    t.assertFalse(result.success);
    t.assertEquals('invalid-input-response', result['error-codes'][0]);
};
