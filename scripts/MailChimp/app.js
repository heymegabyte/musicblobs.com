var Mailchimp = require('mailchimp-api-v3')

var mailchimp = new Mailchimp('eed6cb0c986416058e06f56d02e7a3e7-us18');

var SubscriptionMap = {}
SubscriptionMap['general'] = '7b2eab86b3';
SubscriptionMap['song-of-the-week'] = '53e6224622';
SubscriptionMap['ios'] = '1c879200d5';
SubscriptionMap['android'] = '2bb5b09172';
SubscriptionMap['web'] = '3ebd066f62';
SubscriptionMap['dashboard-user'] = 'b5b1cdf269';
SubscriptionMap['settings'] = '87a145cf0d';
SubscriptionMap['spotify'] = '26ba8072f9';
SubscriptionMap['lastfm'] = '42c3c3e975';
SubscriptionMap['visualizer'] = '6f5504ae60';
SubscriptionMap['email-login'] = '1356737ae1';
SubscriptionMap['phone-login'] = 'f682687ab6';
SubscriptionMap['facebook'] = '97e1557421';
SubscriptionMap['google'] = '373d2e21d3';
SubscriptionMap['twitter'] = '0c1de98d5d';
SubscriptionMap['caster'] = 'c62e9811c7';
SubscriptionMap['link-submitter'] = '0a6fb657b0';
SubscriptionMap['uploader'] = 'c04feb3d4d';
SubscriptionMap['google-assistant'] = '192251470e';
SubscriptionMap['favoriter'] = '9dab6fb8ad';
SubscriptionMap['sharer'] = '355637363c';
SubscriptionMap['sharer-facebook'] = '72c96959e1';
SubscriptionMap['sharer-twitter'] = '08ed545e79';
SubscriptionMap['sharer-tumblr'] = '6820ec4a72';
SubscriptionMap['sharer-pinterest'] = '2ba366d05e';
SubscriptionMap['sharer-reddit'] = 'e52678c912';
SubscriptionMap['sharer-google'] = 'cfad797943';
SubscriptionMap['popular'] = '2659264d29';
SubscriptionMap['all-music'] = '12d592222b';
SubscriptionMap['alternative-rock'] = 'f20726260e';
SubscriptionMap['ambient'] = '498cbec85c';
SubscriptionMap['classical'] = 'c8a0be8a50';
SubscriptionMap['country'] = 'd4d461a653';
SubscriptionMap['dance-edm'] = '6babd8be27';
SubscriptionMap['dancehall'] = 'b989d5c238';
SubscriptionMap['deep-house'] = '374fb9a6ba';
SubscriptionMap['disco'] = '45ad57cddd';
SubscriptionMap['drum-bass'] = 'dc5e494bd6';
SubscriptionMap['dubstep'] = '5c4c35c1bb';
SubscriptionMap['electronic'] = '6c62b3ffad';
SubscriptionMap['folk-singer-songwriter'] = '7b46e44d1a';
SubscriptionMap['hip-hop-rap'] = '37ec38fc47';
SubscriptionMap['house'] = '3492e792af';
SubscriptionMap['indie'] = 'db224ade7f';
SubscriptionMap['jazz-blues'] = '4f68927bd9';
SubscriptionMap['latin'] = '22dc473a91';
SubscriptionMap['metal'] = 'bd83f99cb6';
SubscriptionMap['piano'] = 'd8325b5ef7';
SubscriptionMap['pop'] = 'd4ab199294';
SubscriptionMap['rb-soul'] = '6e65d89f39';
SubscriptionMap['reggae'] = '5a788d621e';
SubscriptionMap['reggaeton'] = '49475ff877';
SubscriptionMap['rock'] = '042be8eea1';
SubscriptionMap['soundtrack'] = '426b255a4f';
SubscriptionMap['techno'] = '7ac8bff66a';
SubscriptionMap['trance'] = '4e0693cd82';
SubscriptionMap['trap'] = '02a4d31706';
SubscriptionMap['triphop'] = '08ca89298a';
SubscriptionMap['world'] = 'abf2009ae0';

let mapped = [];

function deleteFromMap(id) {
  for (var key in SubscriptionMap) {
    if (!SubscriptionMap.hasOwnProperty(key)) continue;
    if (id === SubscriptionMap[key]) {
      SubscriptionMap[key] = 'IS_SUPPOSED_TO_BE_HERE';
    }
  }
}

mailchimp.get({
  path: '/lists/d76b0e871d/interest-categories/07e9b85228/interests?count=50'
}, function (err, result) {
  console.log(result);
  for (const interest of result.interests) {
    deleteFromMap(interest.id);
  }
  mailchimp.get({
    path: '/lists/d76b0e871d/interest-categories/e28c8e147e/interests?count=50'
  }, function (err, result) {
    console.log(result);
    for (const interest of result.interests) {
      deleteFromMap(interest.id);
    }
    mailchimp.get({
      path: '/lists/d76b0e871d/interest-categories/0fe1e71833/interests?count=50'
    }, function (err, result) {
      console.log(result);
      for (const interest of result.interests) {
        deleteFromMap(interest.id);
      }
      mailchimp.get({
        path: '/lists/d76b0e871d/interest-categories/87cf17fa4a/interests?count=50'
      }, function (err, result) {
        console.log(result);
        for (const interest of result.interests) {
          deleteFromMap(interest.id);
        }
        console.log(JSON.stringify(SubscriptionMap));
      });
    });
  });
});
