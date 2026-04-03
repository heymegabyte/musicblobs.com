import * as tumblr from "tumblr";

const oauth = {
  consumer_key: 'WMlpIkrRufFEgQhPBvlCwXmZQNpO8SNNTcgHRy8DQoyCSzvHon',
  consumer_secret: 'px8focHQPlwJoUF6xstHDWRBiuJ4YHwMFYYhG7J449z4pGVOFa',
  token: 'cj1Q6NJvhy79byaXmlUjJfnqdOjo7lgGYAVRf8XeTkdDupriag',
  token_secret: 'D76vk3Cl1JgxwfMQPoDMsyGTx2yuPbCiJj5inHa0gbrPz7P6w6'
};

function postToTumblr(title, url, imageUrl, description) {
  return new Promise(resolve => {
    const blog = new tumblr.Blog("musicblobs.tumblr.com", oauth);
    const options = {
      title: title,
      url: url,
      publisher: "MusicBlobs",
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
    blog.link(options, (error, response) => {
      console.log("Tumblr error", error);
      console.log("Tumblr response", response);
      if (error) {
        console.error("Error posting to Tumblr", error);
        resolve();
      } else {
        console.log("Successfully posted to Tumblr", response);
        resolve();
      }
    });
  });
}

postToTumblr('Sample Title', 'https://musicblobs.com', 'https://hd-art-webp.musicblobs.com/BlocBoy%20JB%20LOOK%20ALIVE%20ft%252E%20Drake-BlocBoy%20JB.jpg?v=26', 'Sample description');
