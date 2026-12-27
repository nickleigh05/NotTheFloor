# Putting the game online

One small server at a flat price, with Cloudflare Tunnel in front of it. That is free, gives you `https` (the microphone needs it),
keeps copies of the photos close to the players, and nobody can see or reach your server directly.

## Why nobody can give you a huge bill

- **Pick a host with a fixed price per month.** The game uses no paid services: no AI, no database in the cloud, nothing that costs money per player.
- **Traffic is the only thing that could cost extra**, so the server counts every byte and stops at `DAILY_TRAFFIC_GB`. Then the game pauses until midnight UTC.
- **Never use hosting that grows by itself** ("serverless", "autoscaling", "pay as you go"). There a flood of visitors is a bill, here it is only a slow game.
- Set a spending alert at your host anyway, if it has one.

How much is `DAILY_TRAFFIC_GB`? Look up how many TB a month are included, take 25 for every TB:

| Included per month | Setting |
|---|---|
| 1 TB | 25 |
| 2 TB or more | 50, that is already the normal setting |

A player uses about 7 MB an hour, plus the photos and the page itself.

## What you need

- A server with Ubuntu or Debian. The smallest one with 2 GB of memory is plenty: 500 players at once used 160 MB and 3% of one processor core.
- A domain name that is in your Cloudflare account. The free plan is enough.

The `trycloudflare.com` address from the README is only for testing. It stops at 200 connections, and you get a new address every time.

## 1. The game

On the server, as a normal user that can use `sudo`:

```
sudo apt update && sudo apt install -y curl git rsync ufw sqlite3
curl -fsSL https://deb.nodesource.com/setup_24.x -o nodesource_setup.sh
sudo -E bash nodesource_setup.sh
sudo apt install -y nodejs

sudo adduser --system --group --home /opt/notthefloor --shell /bin/bash floor
sudo -u floor git clone https://github.com/nickleigh05/NotTheFloor.git /opt/notthefloor/game
cd /opt/notthefloor/game
sudo -u floor npm ci
sudo -u floor npm run build
```

Copy the photos from your own computer, there they are small already. Run this in the project folder **on your computer**:

```
rsync -a backend/content/images backend/content/images.json YOU@YOUR-SERVER:photos/
```

And then on the server, to put them in the right place:

```
sudo cp -r ~/photos/. /opt/notthefloor/game/backend/content/
sudo chown -R floor:floor /opt/notthefloor/game/backend/content
```

## 2. Keep it running

Make the file `/etc/systemd/system/notthefloor.service`. It starts the game with the server, starts it again after a crash,
and only lets it write in its own database folder:

```
[Unit]
Description=Not the Floor
After=network-online.target
Wants=network-online.target

[Service]
User=floor
WorkingDirectory=/opt/notthefloor/game
Environment=HOST=127.0.0.1
Environment=PORT=3000
Environment=DAILY_TRAFFIC_GB=50
ExecStart=/usr/bin/node backend/server.ts
Restart=always
RestartSec=2
MemoryMax=1G
NoNewPrivileges=true
PrivateTmp=true
PrivateDevices=true
ProtectHome=true
ProtectSystem=strict
ReadWritePaths=/opt/notthefloor/game/database

[Install]
WantedBy=multi-user.target
```

```
sudo systemctl daemon-reload
sudo systemctl enable --now notthefloor
curl http://127.0.0.1:3000/api/health     # says {"ok":true}
```

`HOST=127.0.0.1` matters: without it people can go around Cloudflare.

## 3. The tunnel

```
sudo mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main' | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt-get update && sudo apt-get install cloudflared

cloudflared tunnel login                  # opens your browser
cloudflared tunnel create notthefloor     # prints the id of the tunnel
cloudflared tunnel route dns notthefloor play.YOUR-DOMAIN.com
```

Make the file `~/.cloudflared/config.yml`:

```
tunnel: THE-ID
credentials-file: /home/YOU/.cloudflared/THE-ID.json

ingress:
  - hostname: play.YOUR-DOMAIN.com
    service: http://127.0.0.1:3000
  - service: http_status:404
```

```
sudo cloudflared --config /home/YOU/.cloudflared/config.yml service install
sudo systemctl enable --now cloudflared
```

The tunnel has to run on the same server as the game. Otherwise all players look like one visitor to the limits in `backend/limits.ts`.

## 4. Close the doors

```
sudo ufw allow OpenSSH
sudo ufw enable
```

Nothing else has to be open, the tunnel makes its connection from the inside. Log in with an SSH key and not with a password, and put
two-step login on your Cloudflare, GitHub and hosting accounts. Those are worth more to an attacker than the game.

In the Cloudflare dashboard, for your domain:

- **SSL/TLS, Edge Certificates: turn on Always Use HTTPS.** Without `https` the microphone doesn't work.
- **Network: WebSockets on.**
- Leave the cache rules alone. Photos and scripts are kept by themselves, and "cache everything" would show people old rooms.
- Under attack? **Under Attack Mode** makes everybody pass a check first. Turn it off again afterwards.

## 5. Before you share it

- Open the address on a phone with wifi off, play a 1 on 1 and a Daily Floor, and use the microphone.
- Open it in a private window on a computer and join the same room with the phone.
- Give your post a picture. Add these lines to `frontend/index.html` below the other `og:` lines, with your own address. Do it on your own computer, push it, and then follow "Update" below:

  ```
  <meta property="og:url" content="https://play.YOUR-DOMAIN.com/">
  <meta property="og:image" content="https://play.YOUR-DOMAIN.com/preview.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  ```

- Paste the address in the [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) to see what your post will look like. Do this before you post, LinkedIn remembers the first version for days.
- Let a free uptime monitor look at `/api/health` every few minutes, so you hear it when something is wrong.

## Later

**Update.** This ends the games that are being played, so do it when it is quiet:

```
cd /opt/notthefloor/game
sudo -u floor git pull
sudo -u floor npm ci
sudo -u floor npm run build
sudo systemctl restart notthefloor
```

New photo questions? Run `npm run images` on your own computer and copy the photos again, then restart the game.

**Backup.** Players and results are in one file. This makes a copy while the game goes on:

```
sudo -u floor sqlite3 /opt/notthefloor/game/database/game.db ".backup /opt/notthefloor/backup.db"
```

**What is going on?**

```
systemctl status notthefloor
journalctl -u notthefloor --since today
```

**What strangers can still do.** Somebody with a lot of computers can fill all 2000 places, or use up the traffic of the day so that the game
pauses. That is annoying, but it costs you nothing.
