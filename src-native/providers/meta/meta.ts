import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Meta, Title } from "@angular/platform-browser";

import { CHANNELS } from "../../constants/channels";

declare let $;

@Injectable()
export class MetaProvider {
  head;
  playlistJson = {
    "@context": "http://schema.org",
    "@type": "MusicPlaylist",
    name: "Music Blobs Playlist",
    thumbnailUrl: "https://musicblobs.com/assets/images/default-opengraph.jpg",
    //"dateMofified": "2014"
    creator: {
      "@type": "Organization",
      name: "Music Blobs",
      logo: {
        "@type": "ImageObject",
        url: "https://musicblobs.com/assets/icon/apple-touch-icon.png"
      }
    },
    numTracks: 0,
    tracks: []
  };
  listJson = {
    "@context": "http://schema.org",
    "@type": "ItemList",
    itemListElement: []
  };
  writeJsonTimeout;

  constructor(
    private http: HttpClient,
    private meta: Meta,
    private title: Title
  ) {
    this.init();
  }

  init() {
    this.head = $("head");
  }

  refreshMeta(): any {
    this.deletePlaylistMeta();
    this.deleteSongMeta();
    setTimeout(() => {
      let metaUrl = "https://musicblobs.com/meta" + window.location.pathname;
      if (window.location.pathname.substring(0, 12) === "/visualizer/") {
        metaUrl = metaUrl + window.location.search;
        metaUrl.replace("?", "%7B%7BQM%7D%7D");
      }
      this.http.get(metaUrl).subscribe((meta: any) => {
        let type;
        const path = window.location.pathname;
        if (path.substring(0, 12) === "/visualizer/") {
          type = "song";
        } else if (path.substring(0, 9) === "/history/") {
          type = "history";
        } else if (path.substring(0, 11) === "/favorites/") {
          type = "favorites";
        } else if (path.substring(0, 7) === "/chart/") {
          type = "chart";
        } else if (path.substring(0, 6) === "/home/") {
          type = "dashboard";
        } else if (path.substring(0, 5) === "/home") {
          type = "home";
        } else if (path.substring(0, 9) === "/uploads/") {
          type = "user-uploads";
        } else if (path.substring(0, 8) === "/uploads") {
          type = "uploads";
        } else {
          type = "page";
        }
        console.log("Meta retrieved:", meta);
        const pageData = meta[0];
        let linkData, shortUrl;
        const $shortLink = $('link[rel="shortlink"]');
        if (
          meta.length > 1 &&
          window.location.pathname.substring(0, 7) !== "/chart/"
        ) {
          linkData = meta[1];
          shortUrl = linkData.shorturl;
        } else {
          if (pageData.shorturl) {
            shortUrl = pageData.shorturl;
          }
        }
        if (shortUrl) {
          if ($shortLink.length) {
            $shortLink.prop("href", shortUrl);
          } else {
            $("head").append('<link rel="shortlink" href="' + shortUrl + '">');
          }
        } else {
          $shortLink.remove();
        }
        $('link[rel="canonical"]').attr("href", pageData.canonical);
        $('link[hreflang="en"]').attr("href", pageData.canonical);
        let appLink;
        if (pageData.canonical) {
          appLink = pageData.canonical.replace('https://musicblobs.com/', '');
        } else {
          appLink = 'home';
        }
        $('#alternate-android').attr("href", "android-app://com.musicblobs.android/app/" + appLink);
        if (type === "chart") {
          $('link[type="application/rss+xml"]').attr(
            "href",
            "https://feed.musicblobs.com/rss/" +
            path.substring(path.lastIndexOf("/")) +
            ".xml"
          );
        } else if (type === "favorites") {
          $('link[type="application/rss+xml"]').attr(
            "href",
            "https://feed.musicblobs.com/rss/favorites/" + path.substring(path.lastIndexOf("/")) + ".xml"
          );
        } else if (type === "history") {
          $('link[type="application/rss+xml"]').attr(
            "href",
            "https://feed.musicblobs.com/rss/history/" + path.substring(path.lastIndexOf("/")) + ".xml"
          );
        } else if (type === "dashboard") {
          $('link[type="application/rss+xml"]').attr(
            "href",
            "https://feed.musicblobs.com/rss/home/" + path.substring(path.lastIndexOf("/")) + ".xml"
          );
        } else if (type === "uploads") {
          $('link[type="application/rss+xml"]').attr(
            "href",
            "https://feed.musicblobs.com/rss/uploads.xml"
          );
        } else if (type === "user-uploads") {
          $('link[type="application/rss+xml"]').attr(
            "href",
            "https://feed.musicblobs.com/rss/uploads/" + path.substring(path.lastIndexOf("/")) + ".xml"
          );
        } else {
          $('link[type="application/rss+xml"]').attr(
            "href",
            "https://feed.musicblobs.com/rss.xml"
          );
        }
        this.meta.updateTag({
          name: "description",
          content: pageData.description
        });
        this.meta.updateTag({
          name: "keywords",
          content: pageData.keywords
        });
        this.meta.updateTag({
          name: "twitter:title",
          content: pageData.twitterTitle
        });
        this.meta.updateTag({
          name: "twitter:description",
          content: pageData.twitterDescription
        });
        this.meta.updateTag({
          name: "twitter:image",
          content: pageData.twitterImage
        });
        this.meta.updateTag({
          name: "twitter:image:alt",
          content: pageData.twitterImageAlt
        });
        this.meta.updateTag({
          name: "twitter:url",
          content: pageData.twitterUrl
        });
        this.meta.updateTag({
          name: 'twitter:app:url:googleplay',
          content: "blobs://app/" + appLink
        });
        this.meta.updateTag({
          name: 'al:android:url',
          content: "blobs://app/" + appLink
        })
        this.meta.updateTag({
          name: "schema:name",
          content: pageData.googlePlusTitle
        });
        this.meta.updateTag({
          name: "schema:description",
          content: pageData.googlePlusDescription
        });
        this.meta.updateTag({
          name: "schema:image",
          content: pageData.googlePlusImage
        });
        this.meta.updateTag({
          property: "og:title",
          content: pageData.openGraphTitle
        });
        this.meta.updateTag({
          property: "og:description",
          content: pageData.openGraphDescription
        });
        let ogType;
        if (type === "page") {
          ogType = "website";
        } else if (type === "song") {
          ogType = "music.song";
        } else {
          ogType = "music.playlist";
        }
        this.meta.updateTag({
          property: "og:type",
          content: ogType
        });
        this.meta.updateTag({
          property: "og:url",
          content: pageData.openGraphUrl
        });
        this.meta.updateTag({
          property: "og:image",
          content: pageData.openGraphImage
        });
        this.meta.updateTag({
          property: "og:image:alt",
          content: pageData.openGraphImageAlt
        });
        this.meta.updateTag({
          property: "al:web:url",
          content: pageData.canonical
        });
        this.title.setTitle(pageData.title);
      }, err => {
        console.error('meta.ts 227', err);
      });
    }, 0);
  }

  refreshPlaylistMeta(playlist) {
    this.deletePlaylistMeta();
    let index = 0;
    for (const track of playlist) {
      index++;
      this.addPlaylistTrackMeta(track, index);
    }
  }

  writePlaylistJson() {
    $("#music-playlist-json-ld").remove();
    $("#item-list-json-ld").remove();
    const chartSlug = window.location.pathname.substring(
      window.location.pathname.lastIndexOf("/") + 1
    );
    for (const channel of CHANNELS.LIST) {
      if (channel.slug === chartSlug) {
        this.playlistJson.name = channel.chart + " on Music Blobs";
      }
    }
    this.head.append(
      '<script id="music-playlist-json-ld" type="application/ld+json">' +
      JSON.stringify(this.playlistJson) +
      "</script>"
    );
    this.head.append(
      '<script id="item-list-json-ld" type="application/ld+json">' +
      JSON.stringify(this.listJson) +
      "</script>"
    );
  }

  deletePlaylistMeta() {
    $('meta[property="music:song"]').remove();
    $('meta[property="music:song:track"]').remove();
    this.playlistJson.tracks = [];
    this.listJson.itemListElement = [];
  }

  deleteSongMeta() {
    $('meta[property="og:audio"]').remove();
    $('meta[property="og:audio:title"]').remove();
    $('meta[property="og:audio:artist"]').remove();
    $('meta[property="music:musician"]').remove();
    $('meta[property="og:audio:type"]').remove();
    $('meta[property="og:audio:url"]').remove();
    $('meta[property="music:duration"]').remove();
  }

  addPlaylistTrackMeta(track, index) {
    this.head.append(
      '<meta property="music:song" content="https://musicblobs.com/visualizer/' +
      encodeURIComponent(track.id) +
      '">'
    );
    this.head.append(
      '<meta property="music:song:track" content="' + index + '">'
    );
    const url =
      "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
    const playlists = [];
    for (const on of Object.keys(track.on)) {
      const onChart = on.substring(on.indexOf(" - ") + 3);
      for (const channel of CHANNELS.LIST) {
        if (onChart === channel.chart) {
          playlists.push(
            "https://musicblobs.com/chart/" +
            channel.service.toLowerCase() +
            "/" +
            channel.slug
          );
        }
      }
    }
    this.playlistJson.tracks.push({
      "@type": "MusicRecording",
      byArtist:
        track.artist !== ""
          ? track.artist
          : "Unknown artist from " + track.service,
      name: track.title,
      url: url,
      duration: track.duration,
      thumbnailUrl: this.getArt(track),
      genre: track.chart,
      encodingFormat: "audio/mpeg",
      inPlaylist: playlists,
      sameAs: track.postURL,
      interactionStatistic: [
        {
          "@type": "InteractionCounter",
          interactionService: {
            "@type": "Website",
            name: "Music Blobs",
            "@id": "https://musicblobs.com"
          },
          interactionType: "http://schema.org/LikeAction",
          userInteractionCount: track.favorites
        },
        {
          "@type": "InteractionCounter",
          interactionType: "http://schema.org/ListenAction",
          userInteractionCount: track.plays
        }
      ]
    });
    this.listJson.itemListElement.push({
      "@type": "ListItem",
      position: index,
      url: url
    });
    clearTimeout(this.writeJsonTimeout);
    this.writeJsonTimeout = setTimeout(() => {
      this.playlistJson.numTracks = this.playlistJson.tracks.length;
      this.writePlaylistJson();
    }, 3000);
  }

  getArt(track) {
    if (track.lastEditedArt && (new Date().getTime() - track.lastEditedArt.toDate().getTime() < 3600000 * 24)) {
      if (track.artcors !== "" && track.artcors) {
        return track.artcors;
      } else {
        return "/assets/images/placeholder.png";
      }
    }
    let version = 26;
    if (track.lastEditedArt) {
      version = track.lastEditedArt.toDate().getTime();
    }
    return (
      "https://hd-art.musicblobs.com/" + track.fileid + ".jpg?v=" + version
    );
  }

  updateSongMeta(track) {
    const ogAudio = $('meta[property="og:audio"]');
    const ogAudioTitle = $('meta[property="og:audio:title"]');
    const ogAudioArtist = $('meta[property="og:audio:artist"]');
    const musicMusician = $('meta[property="music:musician"]');
    const ogAudioType = $('meta[property="og:audio:type"]');
    const ogAudioUrl = $('meta[property="og:audio:url"]');
    const musicDuration = $('meta[property="music:duration"]');
    if (ogAudio.length) {
      ogAudio.attr(
        "content",
        "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id)
      );
    } else {
      this.head.append(
        '<meta property="og:audio" content="' +
        "https://musicblobs.com/visualizer/" +
        encodeURIComponent(track.id) +
        '">'
      );
    }
    if (ogAudioTitle.length) {
      ogAudioTitle.attr("content", track.title);
    } else {
      this.head.append(
        '<meta property="og:audio:title" content="' + track.title + '">'
      );
    }
    if (track.artist !== "") {
      if (ogAudioArtist.length) {
        ogAudioArtist.attr("content", track.artist);
      } else {
        this.head.append(
          '<meta property="og:audio:artist" content="' + track.artist + '">'
        );
      }
      if (musicMusician.length) {
        musicMusician.attr("content", track.artist);
      } else {
        this.head.append(
          '<meta property="music:musician" content="' + track.artist + '">'
        );
      }
    } else {
      ogAudioArtist.remove();
      musicMusician.remove();
    }
    if (ogAudioType.length) {
      ogAudioType.attr("content", "audio/mpeg");
    } else {
      this.head.append('<meta property="og:audio:type" content="audio/mpeg">');
    }
    if (ogAudioUrl.length) {
      ogAudioUrl.attr("content", track.srccors);
    } else {
      this.head.append(
        '<meta property="og:audio:url" content="' + track.srccors + '">'
      );
    }
    if (musicDuration.length) {
      musicDuration.attr("content", track.duration);
    } else {
      this.head.append(
        '<meta property="music:duration" content="' + track.duration + '">'
      );
    }
  }
}
