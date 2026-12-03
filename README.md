# Amplitude

Amplitude is a webOS music player that connects to a
[Navidrome](https://www.navidrome.org/) server. Designed for TVs and remote
controls, it brings your own music library to the big screen.

## Features

- Browse albums, artists, songs and playlists, or search your library.
- Play music with a queue, shuffle and repeat, including all songs or favorites.
- Favorite songs and albums, and add songs to playlists.
- Display lyrics, including synchronized lyrics, when supported by the server.
- Enjoy a screensaver, album artwork and experimental visualizations.
- Customize audio quality, scrobbling, appearance and the home screen.
- Choose between Norwegian and English.

## Getting started

You need a reachable Navidrome server, an account and a webOS device with
Amplitude installed. Open the app and sign in with your server URL, username
and password. HTTPS is recommended.

Settings, including the password, are stored locally in the app on the device.
Audio-reactive visualizations require the server to allow CORS for audio.

## Install with Homebrew

Each release publishes a webOS package (`.ipk`) and updates a Homebrew formula.
Install the package and a helper command with:

```sh
brew tap kamia033/amplitude https://github.com/kamia033/Amplitude
brew install amplitude
```

To install the app on a TV, enable developer mode on it, install
[`@webosose/ares-cli`](https://www.npmjs.com/package/@webosose/ares-cli)
(`npm install -g @webosose/ares-cli`), add the TV with `ares-setup-device`, then run:

```sh
amplitude-install <device name>
```

## Remote control

Use the arrow keys and OK to navigate. The Back button goes back in the app.
When long-press navigation is enabled in settings, hold Up to jump to the top
menu or Down to jump to the playback bar.

The colored buttons open Now Playing (red), Home (green) and Search (blue).
Yellow cycles through views when experimental visualizations are enabled.

## Development

The app is built with Svelte, TypeScript and Vite. Install Node.js and npm, then:

```sh
git clone https://github.com/kamia033/Amplitude.git
cd Amplitude
npm ci
npm run dev       # Start the development server
npm run check     # Check Svelte and TypeScript
npm run build     # Build the app into dist/
npm run package   # Build and package the app as a webOS IPK
```

The development and build commands generate the app icons and splash screen
automatically. Packaging uses webOS `ares-package`, included in the project's
development dependencies.

## License

See [LICENSE](LICENSE) for license terms.
