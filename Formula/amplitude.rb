class Amplitude < Formula
  desc "Navidrome music player for LG webOS TVs"
  homepage "https://github.com/kamia033/Amplitude"
  url "https://github.com/kamia033/Amplitude/releases/download/v1.2.3/com.amplitude.navidrome_1.2.3_all.ipk"
  version "1.2.3"
  sha256 "b2edb0d7e92ba1ce2e19b8fb25c9a9c0710135b192fb945ba00737c11883b6de"
  license "CC0-1.0"

  def install
    pkgshare.install Dir["*.ipk"].first => "amplitude.ipk"

    (bin/"amplitude-install").write <<~SH
      #!/bin/sh
      if ! command -v ares-install >/dev/null 2>&1; then
        echo "ares-install not found. Install it with: npm install -g @webosose/ares-cli" >&2
        exit 1
      fi
      if [ -z "$1" ]; then
        echo "Usage: amplitude-install <webOS device name>" >&2
        echo "Add a device first with: ares-setup-device" >&2
        exit 1
      fi
      exec ares-install --device "$1" "#{pkgshare}/amplitude.ipk"
    SH
  end

  def caveats
    <<~EOS
      The webOS package is installed at:
        #{opt_pkgshare}/amplitude.ipk

      To install it on a TV, set up the TV with ares-setup-device
      (from @webosose/ares-cli), then run:
        amplitude-install <device name>
    EOS
  end

  test do
    assert_path_exists pkgshare/"amplitude.ipk"
    assert_match "Usage", shell_output("#{bin}/amplitude-install 2>&1", 1)
  end
end
