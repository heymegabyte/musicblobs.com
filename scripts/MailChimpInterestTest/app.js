var Mailchimp = require("mailchimp-api-v3");
var mailchimp = new Mailchimp('eed6cb0c986416058e06f56d02e7a3e7-us18');
mailchimp.patch({
    path: "/lists/d76b0e871d/members/f9811aff61aee1ddb67b8104cf3e649b",
    body: {
        interests: { '498cbec85c': false,
            '9dab6fb8ad': false,
            '7b2eab86b3': false,
            'db224ade7f': false,
            '4f68927bd9': false,
            '22dc473a91': false,
            bd83f99cb6: true,
            d8325b5ef7: true,
            '87a145cf0d': true,
            '53e6224622': false,
            '26ba8072f9': false,
            '3ebd066f62': false }
    }
}).then(function (result) {
    console.log('Interests patch result', result);
})["catch"](function (e) {
    console.error('Failed to patch interests', e);
});
