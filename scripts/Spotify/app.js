var SpotifyWebApi = require('spotify-web-api-node');
// credentials are optional
var accessToken = 'BQCdn8Nqvi_BekSSeopD6J21JInfdQdzX6GBweCVsQgE1aalhT7qN3I6o86suaoNB6fGcDj7180Xk76r6wyzTIPZF9PJLxpvcz_3NFRX79mH6tm_8R7HCzCgpvWrV0_6SPuD1ZfV6ITGRj3QofNeYqgZNPsVssQgNdH4PtvDWub6M5_eAwpmQs-dMv2laUHF4adLpz2At66wbRXUatptQ-m_aQz0R46o';
var refreshToken = 'AQCPG6tn9AC-RmnO8OxC0c7O5enrh1mNdMt1Vpt_DVP-4RoJPKmtuBHI_ThqYXJzfFSzgm9USFjtzrO2FPJJmQU-oIdtCJwtCa21Qnf4daODVs25eoLpp9dAKUtDB8KJT4k7rw';
var editorsPicks = '6J20tmfAC6XInnlfNQYUxZ';
var uid = 'vayQlvBKWIWhBbkxzu1UiNs8BLo1';
function favoriteTrack() {
    var spotifyApi = new SpotifyWebApi({
        clientId: '60a67318fc5446dba3227cbcf91e6b4b',
        clientSecret: 'f2480053afad400eb0b0be8bdb9e6d20',
        redirectUri: 'https://auth.musicblobs.com/api/auth/spotify'
    });
    spotifyApi.setAccessToken(accessToken);
    spotifyApi.setRefreshToken(refreshToken);
    var scopes = ['user-read-private', 'user-read-email'], redirectUri = 'https://auth.musicblobs.com/api/auth/spotify', clientId = '60a67318fc5446dba3227cbcf91e6b4b', state = 'some-state-of-my-choice';
    var authorizedURL = spotifyApi.createAuthorizeURL(scopes, state);
    console.log(authorizedURL);
    spotifyApi.createPlaylist('Music Blobs Favorites', { 'public': true })
        .then(function (data) {
        console.log('Created playlist!');
        console.log(data);
        /*spotifyApi.uploadCustomPlaylistCoverImage('5ieJqeLJjjI8iJWaxeBLuK', 'longbase64uri')
          .then(function (data) {
            console.log('Playlsit cover image uploaded!');
          }, function (err) {
            console.log('Something went wrong!', err);
          });*/
    }, function (err) {
        console.log('Something went wrong!', err);
    });
}
function unfavoriteTrack() {
}
favoriteTrack();
