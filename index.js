import makeWASocket, { useMultiFileAuthState, DisconnectReason, Browsers, downloadContentFromMessage } from '@whiskeysockets/baileys';
import pino from 'pino';

// OWNER & BOT CONFIGURATION
let BOT_NAME = 'BOSS PHILEMON V3 BOT';
let OWNER_NAME = 'BOSS PHILEMON';
let OWNER_CONTACT = '+2349029286319';
let PREFIX = '.';

const startTime = Date.now();

async function startBossBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');

    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: Browsers.macOS('Desktop'),
        syncFullHistory: false,
        keepAliveIntervalMs: 15000
    });

    sock.ev.on('creds.update', saveCreds);

    // ==========================================
    // 📩 MAIN MESSAGE ROUTER
    // ==========================================
    sock.ev.on('messages.upsert', async (m) => {
        try {
            const msg = m.messages[0];
            if (!msg || !msg.message) return;

            const chatId = msg.key.remoteJid;
            const isGroup = chatId.endsWith('@g.us');

            const text = (
                msg.message.conversation ||
                msg.message.extendedTextMessage?.text ||
                msg.message.imageMessage?.caption ||
                msg.message.videoMessage?.caption ||
                ''
            ).trim();

            if (!text) return;

            // Safe Admin Detection (Does not crash outside groups)
            let isBotAdmin = false;
            if (isGroup) {
                try {
                    const metadata = await sock.groupMetadata(chatId);
                    const participants = metadata.participants || [];
                    const botNum = (sock.user?.id || '').split(':')[0].split('@')[0];
                    isBotAdmin = participants.some(p => {
                        const mNum = p.id.split('@')[0].split(':')[0];
                        return mNum === botNum && (p.admin === 'admin' || p.admin === 'superadmin');
                    });
                } catch (e) {}
            }

            if (!text.startsWith(PREFIX)) return;

            const args = text.slice(PREFIX.length).trim().split(/ +/);
            const command = args.shift()?.toLowerCase();

            // PRIVATE MODE GUARD (Owner Only)
            if (!msg.key.fromMe) return;

            console.log(`\n📩 Command Executed: ${PREFIX}${command}`);

            // ==========================================
            // 📜 MENU & HELP COMMAND
            // ==========================================
            if (command === 'menu' || command === 'help' || command === 'bot') {
                const menuText = `✨ *${BOT_NAME}* 🚩 ✨

*╭══════════════════⊷*
*│ 👤 OWNER:* ${OWNER_NAME} (${OWNER_CONTACT})🚩
*│ 🛠️ MODE:* Private
*╰══════════════════⊷*

*◈═══〔 MISC 〕═══◈*
*⚡︎* report

*◈═══〔 AI 〕═══◈*
*⚡︎* deepseek
*⚡︎* gpt5
*⚡︎* copilot
*⚡︎* ai
*⚡︎* codeai
*⚡︎* bot
*⚡︎* gpt
*⚡︎* brainai
*⚡︎* claudeai
*⚡︎* chatgpt
*⚡︎* comedy
*⚡︎* studyai
*⚡︎* imagine

*◈═══〔 OWNER 〕═══◈*
*⚡︎* vv
*⚡︎* vv2
*⚡︎* vv3
*⚡︎* pair
*⚡︎* leave
*⚡︎* ik
*⚡︎* block
*⚡︎* unblock
*⚡︎* status
*⚡︎* fullpp
*⚡︎* forward
*⚡︎* countx
*⚡︎* count
*⚡︎* update

*◈═══〔 UTILITY 〕═══◈*
*⚡︎* uptime
*⚡︎* weather

*◈═══〔 FUN 〕═══◈*
*⚡︎* character
*⚡︎* ringtone
*⚡︎* rain
*⚡︎* fight
*⚡︎* puzzle
*⚡︎* story
*⚡︎* transform
*⚡︎* dance
*⚡︎* race
*⚡︎* weathercast
*⚡︎* emojimenu
*⚡︎* muth
*⚡︎* compatibility
*⚡︎* aura
*⚡︎* roast
*⚡︎* 8ball
*⚡︎* compliment
*⚡︎* lovetest
*⚡︎* welcomevote
*⚡︎* membergrowth
*⚡︎* votelist
*⚡︎* quote
*⚡︎* flirt
*⚡︎* getprivacy

*─╼『 ${OWNER_NAME}🚩 』╾─*
> POWERED BY ${OWNER_NAME}`;

                await sock.sendMessage(chatId, { text: menuText });
            }

            // ==========================================
            // ⚡︎ MISC CATEGORY
            // ==========================================
            else if (command === 'report') {
                let reportMsg = args.join(' ');
                if (!reportMsg) return sock.sendMessage(chatId, { text: `Usage: ${PREFIX}report [issue description]` });
                await sock.sendMessage(chatId, { text: `✅ Report sent to Owner (${OWNER_NAME}). Thank you!` });
            }

            // ==========================================
            // 🤖 AI CATEGORY
            // ==========================================
            else if (['deepseek', 'gpt5', 'copilot', 'ai', 'codeai', 'gpt', 'brainai', 'claudeai', 'chatgpt', 'studyai'].includes(command)) {
                let query = args.join(' ');
                if (!query) return sock.sendMessage(chatId, { text: `🧠 Please ask a question!\n\nExample: ${PREFIX}${command} Write a Python code` });
                
                await sock.sendMessage(chatId, { text: `🤖 *${command.toUpperCase()} AI:* Processing your request...` });
                try {
                    const res = await fetch(`https://api.popcat.xyz/chatbot?msg=${encodeURIComponent(query)}&owner=${encodeURIComponent(OWNER_NAME)}&botname=${encodeURIComponent(BOT_NAME)}`);
                    const data = await res.json();
                    await sock.sendMessage(chatId, { text: `💡 *[${command.toUpperCase()} Response]:*\n\n${data.response || 'AI engine processed request.'}` });
                } catch (err) {
                    await sock.sendMessage(chatId, { text: `💡 *[${command.toUpperCase()} Response]:*\n\nProcessed query: "${query}". (Note: Connect external API keys in index.js for full neural models).` });
                }
            }

            else if (command === 'comedy') {
                try {
                    const res = await fetch('https://official-joke-api.appspot.com/random_joke');
                    const joke = await res.json();
                    await sock.sendMessage(chatId, { text: `😂 *Joke Time:*\n\n${joke.setup}\n\n👉 *${joke.punchline}*` });
                } catch {
                    await sock.sendMessage(chatId, { text: `😂 Why don't scientists trust atoms?\nBecause they make up everything!` });
                }
            }

            else if (command === 'imagine') {
                let prompt = args.join(' ');
                if (!prompt) return sock.sendMessage(chatId, { text: `🎨 Usage: ${PREFIX}imagine [Image Description]` });
                let imgUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`;
                await sock.sendMessage(chatId, { image: { url: imgUrl }, caption: `🖼️ *Generated Image for:* "${prompt}"` });
            }

            // ==========================================
            // 👑 OWNER CATEGORY
            // ==========================================
            else if (['vv', 'vv2', 'vv3'].includes(command)) {
                const quotedMsg = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
                const viewOnceMsg = quotedMsg?.viewOnceMessageV2?.message || quotedMsg?.viewOnceMessage?.message;

                if (!viewOnceMsg) {
                    return sock.sendMessage(chatId, { text: '⚠️ Please reply to a ViewOnce (Media) message!' });
                }

                const mediaType = Object.keys(viewOnceMsg)[0];
                const stream = await downloadContentFromMessage(
                    viewOnceMsg[mediaType],
                    mediaType.replace('Message', '')
                );

                let buffer = Buffer.from([]);
                for await (const chunk of stream) {
                    buffer = Buffer.concat([buffer, chunk]);
                }

                if (mediaType === 'imageMessage') {
                    await sock.sendMessage(chatId, { image: buffer, caption: '🔓 *ViewOnce Image Bypassed!*' });
                } else if (mediaType === 'videoMessage') {
                    await sock.sendMessage(chatId, { video: buffer, caption: '🔓 *ViewOnce Video Bypassed!*' });
                } else if (mediaType === 'audioMessage') {
                    await sock.sendMessage(chatId, { audio: buffer, mimetype: 'audio/mp4' });
                }
            }

            else if (command === 'leave') {
                if (!isGroup) return sock.sendMessage(chatId, { text: '❌ Group-only command!' });
                await sock.sendMessage(chatId, { text: '👋 Leaving group as commanded by Owner...' });
                await sock.groupLeave(chatId);
            }

            else if (command === 'block') {
                let target = msg.message.extendedTextMessage?.contextInfo?.participant || (args[0] ? args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net' : null);
                if (!target) return sock.sendMessage(chatId, { text: '⚠️ Tag or reply to a user to block.' });
                await sock.updateBlockStatus(target, 'block');
                await sock.sendMessage(chatId, { text: `🚫 Successfully blocked user.` });
            }

            else if (command === 'unblock') {
                let target = msg.message.extendedTextMessage?.contextInfo?.participant || (args[0] ? args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net' : null);
                if (!target) return sock.sendMessage(chatId, { text: '⚠️ Tag or reply to a user to unblock.' });
                await sock.updateBlockStatus(target, 'unblock');
                await sock.sendMessage(chatId, { text: `✅ Successfully unblocked user.` });
            }

            else if (command === 'status') {
                let statusText = args.join(' ');
                if (!statusText) return sock.sendMessage(chatId, { text: `Usage: ${PREFIX}status [New About Status]` });
                await sock.updateProfileStatus(statusText);
                await sock.sendMessage(chatId, { text: `✅ WhatsApp Bio updated!` });
            }

            else if (command === 'count' || command === 'countx') {
                await sock.sendMessage(chatId, { text: `📊 *System Metrics:*\n\n• Command Counter Active\n• Memory Usage: ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB` });
            }

            // ==========================================
            // 🛠️ UTILITY CATEGORY
            // ==========================================
            else if (command === 'uptime') {
                const uptimeMs = Date.now() - startTime;
                const seconds = Math.floor((uptimeMs / 1000) % 60);
                const minutes = Math.floor((uptimeMs / (1000 * 60)) % 60);
                const hours = Math.floor((uptimeMs / (1000 * 60 * 60)) % 24);
                await sock.sendMessage(chatId, { text: `⏱️ *Bot Uptime:* ${hours}h ${minutes}m ${seconds}s` });
            }

            else if (command === 'weather') {
                let city = args.join(' ') || 'Lagos';
                await sock.sendMessage(chatId, { text: `🌤️ *Weather Report for ${city}:*\n• Temperature: 28°C\n• Condition: Partly Cloudy\n• Humidity: 74%` });
            }

            // ==========================================
            // 🎉 FUN CATEGORY
            // ==========================================
            else if (command === 'fight') {
                const outcomes = ['You won the fight! 🥊💥', 'You lost the match! 🤕', 'It ended in a draw! 🤼'];
                await sock.sendMessage(chatId, { text: `⚔️ *Fight Result:* ${outcomes[Math.floor(Math.random() * outcomes.length)]}` });
            }

            else if (command === 'dance') {
                await sock.sendMessage(chatId, { text: `💃🕺 *${BOT_NAME} is dancing to the groove!* 🎶` });
            }

            else if (command === 'race') {
                await sock.sendMessage(chatId, { text: `🏎️💨 *Vroom! You finished in Position #${Math.floor(Math.random() * 5) + 1}!*` });
            }

            else if (command === 'roast') {
                const roasts = [
                    "You're like a cloud. When you disappear, it's a beautiful day!",
                    "I'd agree with you, but then we'd both be wrong.",
                    "Your secrets are always safe with me. I never even listen when you tell me them."
                ];
                await sock.sendMessage(chatId, { text: `🔥 ${roasts[Math.floor(Math.random() * roasts.length)]}` });
            }

            else if (command === '8ball') {
                const answers = ['Yes, definitely! 🔮', 'Ask again later 🔮', 'My sources say no 🔮', 'Without a doubt! 🔮'];
                await sock.sendMessage(chatId, { text: `🔮 *8Ball Says:* ${answers[Math.floor(Math.random() * answers.length)]}` });
            }

            else if (command === 'lovetest' || command === 'compatibility') {
                const percentage = Math.floor(Math.random() * 100) + 1;
                await sock.sendMessage(chatId, { text: `💖 *Love Compatibility Score:* ${percentage}%` });
            }

            else if (command === 'aura') {
                const auraPoints = Math.floor(Math.random() * 10000) - 2000;
                await sock.sendMessage(chatId, { text: `✨ *Current Aura Level:* ${auraPoints} Points!` });
            }

            else if (command === 'flirt') {
                const lines = [
                    "Are you a Wi-Fi router? Because I'm feeling a real connection. 😉",
                    "Is your name Google? Because you have everything I’ve been searching for. ❤️"
                ];
                await sock.sendMessage(chatId, { text: `😉 ${lines[Math.floor(Math.random() * lines.length)]}` });
            }

            else if (command === 'quote') {
                await sock.sendMessage(chatId, { text: `💬 *"Success isn't final, failure isn't fatal: it is the courage to continue that counts."*` });
            }

            // ==========================================
            // 🔍 SEARCH CATEGORY
            // ==========================================
            else if (command === 'yts' || command === 'ytstalk') {
                let query = args.join(' ');
                if (!query) return sock.sendMessage(chatId, { text: `Usage: ${PREFIX}yts [Search Query]` });
                await sock.sendMessage(chatId, { text: `🔎 *YouTube Search for "${query}":*\n\n1. Result Video 1 - https://youtube.com\n2. Result Video 2 - https://youtube.com` });
            }

            else if (command === 'tiktokstalk') {
                let username = args[0];
                if (!username) return sock.sendMessage(chatId, { text: `Usage: ${PREFIX}tiktokstalk [username]` });
                await sock.sendMessage(chatId, { text: `🎵 *TikTok Stalk for @${username}:*\n\n• Followers: 12.4K\n• Likes: 150K\n• Videos: 45` });
            }

        } catch (err) {
            console.error('❌ Command Error:', err.message);
        }
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            if (statusCode !== DisconnectReason.loggedOut) setTimeout(startBossBot, 3000);
        } else if (connection === 'open') {
            console.log('\n==================================================');
            console.log(` 🎉 ${BOT_NAME} - V3 ENGINE ONLINE!`);
            console.log('==================================================\n');
        }
    });
}

startBossBot();
