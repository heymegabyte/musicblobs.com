"use strict";
exports.__esModule = true;
var tumblr = require("tumblr");
var oauth = {
    consumer_key: 'QZ0mbdz0ufgfmQxdPIWqvpF7fePTrgDFifIbF0FNj9DEhAAiX8',
    consumer_secret: 'QETmrEAdZPCWbayp15xPHUN3hmHvmvJuPK9DS9bgwLK6QtkoSa',
    token: 'j7c9HWWEtvl2vFA4inxufCFeRRqaNxmkJa5Mw1dvwljRlF7lQI',
    token_secret: 'pz99DJSkVWiD7VLXNYsWtVv52fbsefNHQ5UfkXnUP4IRYwKFJZ'
};
function postToTumblr(title, url, imageUrl, description) {
    return new Promise(function (resolve) {
        var blog = new tumblr.Blog("musicblobs.tumblr.com", oauth);
        var options = {
            title: title,
            url: url,
            publisher: "Music Blobs",
            photos: [
                {
                    caption: title,
                    original_size: {
                        width: 500,
                        height: 500,
                        url: imageUrl
                    }
                }
            ],
            description: description
        };
        blog.link(options, function (error, response) {
            console.log("Tumblr error", error);
            console.log("Tumblr response", response);
            if (error) {
                console.error("Error posting to Tumblr", error);
                resolve();
            }
            else {
                console.log("Successfully posted to Tumblr", response);
                resolve();
            }
        });
    });
}
postToTumblr('Sample Title', 'https://musicblobs.com', 'https://hd-art-webp.musicblobs.com/BlocBoy%20JB%20LOOK%20ALIVE%20ft%252E%20Drake-BlocBoy%20JB.jpg?v=26', 'Sample description');
