/* Shared by the page renderers and the click-to-load player. */
(function (factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else window.AfriMusicEmbed = factory();
})(function () {
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function sources(media) {
    if (!media) return null;
    const { provider, id } = media;
    if (provider === 'youtube' && /^[\w-]{11}$/.test(id)) {
      return {
        label: 'YouTube',
        embed: 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1',
        url: 'https://www.youtube.com/watch?v=' + id
      };
    }
    if (provider === 'spotify' && /^[a-zA-Z0-9]{22}$/.test(id)) {
      return {
        label: 'Spotify',
        embed: 'https://open.spotify.com/embed/track/' + id,
        url: 'https://open.spotify.com/track/' + id
      };
    }
    if (provider === 'apple' && /^(?:(?:ng|us)\/)?\d{8,12}\/\d{8,12}$/.test(id)) {
      const [country, album, track] = (id.split('/').length === 2 ? 'ng/' + id : id).split('/');
      const path = '/' + country + '/album/' + album + '?i=' + track;
      return {
        label: 'Apple Music',
        embed: 'https://embed.music.apple.com' + path,
        url: 'https://music.apple.com' + path
      };
    }
    if (provider === 'apple-album' && /^\d{8,12}$/.test(id)) {
      return {
        label: 'Apple Music',
        embed: 'https://embed.music.apple.com/ng/album/' + id,
        url: 'https://music.apple.com/ng/album/' + id
      };
    }
    if (provider === 'audiomack' && /^[a-z0-9_-]+\/[a-z0-9-]+$/.test(id)) {
      const [artist, song] = id.split('/');
      const path = '/' + artist + '/song/' + song;
      return {
        label: 'Audiomack',
        embed: 'https://audiomack.com/embed' + path,
        url: 'https://audiomack.com' + path
      };
    }
    return null;
  }

  function trigger(media, title, label = 'Play', context = title) {
    const source = sources(media);
    if (!source) return '<small class="listen-unavailable">Listening link awaiting verification</small>';
    const outbound=label==='Play'?` <a class="listen-direct" href="${source.url}" target="_blank" rel="noopener noreferrer">Open in ${source.label}</a>`:'';
    if (label === 'Play' && media.provider === 'apple') label = 'Preview';
    return `<a class="music-play" href="${source.url}" target="_blank" rel="noopener noreferrer" data-music-provider="${media.provider}" data-music-id="${media.id}" data-music-title="${escape(title)}" aria-label="${escape(label === 'Play teaser' ? 'Play teaser for ' + context : label === 'Preview' ? 'Play preview of ' + title : 'Play ' + title)}"><span aria-hidden="true">▶</span> ${escape(label)}</a>${outbound}`;
  }

  function streamTrigger(row) {
    return row.type === 'songs'
      ? trigger({ provider: 'spotify', id: row.spotifyId }, row.title + ' by ' + row.artist)
      : '';
  }

  return { sources, trigger, streamTrigger };
});
