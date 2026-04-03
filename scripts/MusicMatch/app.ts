const musicmatch = require('musicmatch')({apikey:"c77143c894409b195efd387c58622441"});

musicmatch.track({track_mbid:'12482a20-0ac3-4dd6-ba4a-b96c7d9551a1'})
    .then(function(data){
        console.log(JSON.stringify(data.message.body));
    }).catch(function(err){
        console.log(err);
});

/*musicmatch.trackSubtitle({track_mbid:'64282194-2661-4b21-af3b-fc5934560ca7'})
    .then(function(data){
        console.log(data);
    }).catch(function(err){
        console.log(err);
});*/

musicmatch.trackLyrics({track_mbid:'12482a20-0ac3-4dd6-ba4a-b96c7d9551a1'})
    .then(function(data){
      console.log(data);
        console.log(JSON.stringify(data.message.body));
    }).catch(function(err){
        console.log('ERRORRRRR', err);
});

musicmatch.artist({artist_mbid:'aa2c5e55-57f5-42a7-a0e4-4a02cd9399b1'})
    .then(function(data){
        console.log(JSON.stringify(data.message.body));
    }).catch(function(err){
        console.log(err);
});
