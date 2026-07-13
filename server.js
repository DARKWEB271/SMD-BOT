const express = require('express');
const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');
require('dotenv').config();

// ============================================================
// CONFIGURATION — NEW TOKEN
// ============================================================

const BOT_TOKEN = '8850970823:AAG570wPGiDMzAUlOPisoXzMc3LFJPjxqus';
const PORT = process.env.PORT || 3000;

// Required channels to join
const REQUIRED_CHANNELS = [
    {
        id: '@itx_talha804',
        name: 'Main Channel',
        link: 'https://t.me/itx_talha804'
    }
];

// Developer info
const DEVELOPER = {
    name: 'GURU TALHA',
    contacts: ['@Itxtalha750', '@itx_GuRu410']
};

// ============================================================
// EXPRESS APP
// ============================================================

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================================
// TELEGRAM BOT
// ============================================================

let bot = new TelegramBot(BOT_TOKEN, { polling: true });

// ============================================================
// DATABASE (In-Memory)
// ============================================================

const users = {};
const stats = {
    totalUsers: 0,
    totalDownloads: 0,
    startTime: new Date().toISOString()
};

// ============================================================
// CHECK IF USER JOINED CHANNELS
// ============================================================

async function checkUserJoined(userId) {
    try {
        const results = await Promise.all(
            REQUIRED_CHANNELS.map(async (channel) => {
                try {
                    const member = await bot.getChatMember(channel.id, userId);
                    const status = member.status;
                    return {
                        channel: channel.id,
                        joined: ['member', 'administrator', 'creator'].includes(status)
                    };
                } catch (error) {
                    return { channel: channel.id, joined: false };
                }
            })
        );
        return results.every(r => r.joined);
    } catch (error) {
        return false;
    }
}

// ============================================================
// SEND JOIN REQUIRED MESSAGE
// ============================================================

async function sendJoinRequired(chatId) {
    const keyboard = {
        inline_keyboard: [
            [{ text: '📢 Join Channel', url: REQUIRED_CHANNELS[0].link }],
            [{ text: '✅ Check Membership', callback_data: 'check_membership' }],
            [{ text: '👑 Developer', callback_data: 'developer' }]
        ]
    };

    await bot.sendMessage(
        chatId,
        `🔒 JOIN REQUIRED\n\n` +
        `⚠️ Please join the channel below before using the bot.\n\n` +
        `📢 Channel: ${REQUIRED_CHANNELS[0].link}\n\n` +
        `After joining, tap "Check Membership".\n\n` +
        `👑 GURU TALHA`,
        {
            reply_markup: keyboard
        }
    );
}

// ============================================================
// SEND MAIN MENU
// ============================================================

async function sendMainMenu(chatId, firstName) {
    const runtime = getRuntime();

    const keyboard = {
        inline_keyboard: [
            [{ text: '📱 Instagram', callback_data: 'instagram' }],
            [{ text: '🎵 TikTok', callback_data: 'tiktok' }],
            [{ text: '▶️ YouTube', callback_data: 'youtube' }],
            [{ text: '📘 Facebook', callback_data: 'facebook' }],
            [{ text: '📌 Pinterest', callback_data: 'pinterest' }],
            [{ text: '🎵 Search Music', callback_data: 'search_music' }],
            [{ text: '📊 Stats', callback_data: 'stats' }],
            [{ text: 'ℹ️ Help', callback_data: 'help' }],
            [{ text: '👑 Developer', callback_data: 'developer' }]
        ]
    };

    await bot.sendMessage(
        chatId,
        `👑 GURU MEDIA DOWNLOADER\n\n` +
        `👤 User: ${firstName}\n` +
        `⏱️ Runtime: ${runtime}\n` +
        `👨‍💻 Developer: GURU TALHA\n\n` +
        `📥 Supported: TikTok, Facebook, Instagram, Pinterest, YouTube\n\n` +
        `📌 How to Use:\n` +
        `Just drop any video link and bot will auto-detect!\n\n` +
        `🔗 Supports:\n` +
        `• TikTok\n` +
        `• Instagram\n` +
        `• YouTube\n` +
        `• Facebook\n` +
        `• Pinterest\n\n` +
        `🎵 Search Music: /search (song name)\n\n` +
        `👑 GURU TALHA`,
        {
            reply_markup: keyboard
        }
    );
}

// ============================================================
// GET RUNTIME
// ============================================================

function getRuntime() {
    const start = new Date(stats.startTime);
    const now = new Date();
    const diff = Math.floor((now - start) / 1000);
    const days = Math.floor(diff / 86400);
    const hours = Math.floor((diff % 86400) / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    
    if (days > 0) {
        return `${days}d ${hours}h ${minutes}m`;
    }
    return `${hours}h ${minutes}m`;
}

// ============================================================
// DOWNLOAD VIDEO — REAL API
// ============================================================

async function downloadVideo(url) {
    try {
        const apiUrl = `https://api.vevioz.com/api/button/mp4/${encodeURIComponent(url)}`;
        const response = await axios.get(apiUrl, { timeout: 30000 });
        
        if (response.data && response.data.url) {
            return { success: true, url: response.data.url, title: response.data.title || 'Video' };
        }
        return { success: false, error: 'No download link found' };
    } catch (error) {
        try {
            const fallbackUrl = `https://api.tikmate.cc/api?url=${encodeURIComponent(url)}`;
            const fallbackResponse = await axios.get(fallbackUrl, { timeout: 30000 });
            if (fallbackResponse.data && fallbackResponse.data.url) {
                return { success: true, url: fallbackResponse.data.url, title: fallbackResponse.data.title || 'Video' };
            }
        } catch (e) {}
        
        return { success: false, error: 'Could not download video. Try another link.' };
    }
}

// ============================================================
// TELEGRAM COMMANDS
// ============================================================

// ============================================================
// /start — Main Entry
// ============================================================

bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const firstName = msg.from.first_name || 'User';

    if (!users[userId]) {
        users[userId] = { joinedAt: new Date().toISOString(), downloads: 0 };
        stats.totalUsers++;
    }

    const joined = await checkUserJoined(userId);
    
    if (!joined) {
        await sendJoinRequired(chatId);
    } else {
        await sendMainMenu(chatId, firstName);
    }
});

// ============================================================
// CALLBACK QUERIES
// ============================================================

bot.on('callback_query', async (query) => {
    const chatId = query.message.chat.id;
    const userId = query.from.id;
    const data = query.data;
    const firstName = query.from.first_name || 'User';

    await bot.answerCallbackQuery(query.id);

    switch (data) {
        case 'check_membership': {
            const joined = await checkUserJoined(userId);
            if (joined) {
                await bot.deleteMessage(chatId, query.message.message_id);
                await sendMainMenu(chatId, firstName);
            } else {
                await bot.sendMessage(
                    chatId,
                    '❌ You haven\'t joined the channel yet. Please join and try again.'
                );
            }
            break;
        }

        case 'developer': {
            const contacts = DEVELOPER.contacts.map(c => `• ${c}`).join('\n');
            await bot.sendMessage(
                chatId,
                `👑 Developer Info\n\n` +
                `👨‍💻 Name: ${DEVELOPER.name}\n\n` +
                `📞 Contact:\n${contacts}\n\n` +
                `📢 Channel: ${REQUIRED_CHANNELS[0].link}\n\n` +
                `👑 GURU TALHA`
            );
            break;
        }

        case 'instagram':
        case 'tiktok':
        case 'youtube':
        case 'facebook':
        case 'pinterest': {
            const platform = data.charAt(0).toUpperCase() + data.slice(1);
            await bot.sendMessage(
                chatId,
                `📱 ${platform} Downloader\n\n` +
                `Send me a ${platform} video link and I'll download it for you!\n\n` +
                `Example: https://www.${data}.com/...`
            );
            break;
        }

        case 'search_music': {
            await bot.sendMessage(
                chatId,
                `🎵 Search Music\n\n` +
                `Use: /search (song name)\n\n` +
                `Example: /search Atif Aslam`
            );
            break;
        }

        case 'stats': {
            const user = users[userId] || { downloads: 0 };
            const runtime = getRuntime();
            await bot.sendMessage(
                chatId,
                `📊 GURU MEDIA DOWNLOADER — Stats\n\n` +
                `👤 User: ${firstName}\n` +
                `📥 Downloads: ${user.downloads || 0}\n` +
                `👥 Total Users: ${stats.totalUsers}\n` +
                `📦 Total Downloads: ${stats.totalDownloads}\n` +
                `⏱️ Runtime: ${runtime}\n\n` +
                `👑 GURU TALHA`
            );
            break;
        }

        case 'help': {
            await bot.sendMessage(
                chatId,
                `ℹ️ GURU MEDIA DOWNLOADER — Help\n\n` +
                `📌 How to Use:\n` +
                `1. Send a video link from any platform\n` +
                `2. Bot will auto-detect and download\n\n` +
                `📱 Supported Platforms:\n` +
                `• TikTok\n` +
                `• Instagram\n` +
                `• YouTube\n` +
                `• Facebook\n` +
                `• Pinterest\n\n` +
                `🎵 Music Search:\n` +
                `/search (song name)\n\n` +
                `👑 GURU TALHA`
            );
            break;
        }

        default:
            await bot.sendMessage(chatId, '❌ Unknown option');
    }
});

// ============================================================
// HANDLE VIDEO LINKS
// ============================================================

bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text = msg.text;

    if (!text || text.startsWith('/')) return;

    const joined = await checkUserJoined(userId);
    if (!joined) {
        await sendJoinRequired(chatId);
        return;
    }

    const urlPattern = /(https?:\/\/[^\s]+)/g;
    const urls = text.match(urlPattern);

    if (!urls) {
        if (text.toLowerCase().startsWith('search ') || text.toLowerCase().startsWith('/search ')) {
            const query = text.replace(/^\/?search\s+/i, '').trim();
            await handleMusicSearch(chatId, query);
            return;
        }

        await bot.sendMessage(
            chatId,
            `❌ Please send a valid video link.\n\n` +
            `Supported platforms:\n` +
            `• TikTok\n` +
            `• Instagram\n` +
            `• YouTube\n` +
            `• Facebook\n` +
            `• Pinterest`
        );
        return;
    }

    const url = urls[0];
    const msg1 = await bot.sendMessage(
        chatId,
        `🔄 Downloading video...\n\n` +
        `🔗 ${url}\n\n` +
        `⏳ Please wait...`
    );

    try {
        const result = await downloadVideo(url);

        if (result.success && result.url) {
            if (users[userId]) {
                users[userId].downloads = (users[userId].downloads || 0) + 1;
            }
            stats.totalDownloads++;

            await bot.sendVideo(chatId, result.url, {
                caption: `✅ Download Complete!\n\n` +
                        `📥 Platform: Auto-Detected\n` +
                        `🎬 Title: ${result.title || 'Video'}\n\n` +
                        `👑 GURU TALHA`
            });

            await bot.deleteMessage(chatId, msg1.message_id);
        } else {
            await bot.editMessageText(
                `❌ Download Failed\n\n` +
                `Could not download video from this link.\n\n` +
                `🔄 Try:\n` +
                `• Check if link is correct\n` +
                `• Try another platform\n` +
                `• Use /help for support\n\n` +
                `👑 GURU TALHA`,
                {
                    chat_id: chatId,
                    message_id: msg1.message_id
                }
            );
        }
    } catch (error) {
        await bot.editMessageText(
            `❌ Error\n\n` +
            `Something went wrong: ${error.message}\n\n` +
            `👑 GURU TALHA`,
            {
                chat_id: chatId,
                message_id: msg1.message_id
            }
        );
    }
});

// ============================================================
// MUSIC SEARCH
// ============================================================

async function handleMusicSearch(chatId, query) {
    try {
        const msg1 = await bot.sendMessage(
            chatId,
            `🎵 Searching for: ${query}\n⏳ Please wait...`
        );

        const response = await axios.get(
            `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=5`
        );

        if (response.data && response.data.data && response.data.data.length > 0) {
            let result = `🎵 Search Results for: ${query}\n\n`;
            for (let i = 0; i < Math.min(response.data.data.length, 5); i++) {
                const track = response.data.data[i];
                result += `${i+1}. ${track.title} — ${track.artist.name}\n`;
                result += `   🎧 Listen: ${track.link}\n\n`;
            }
            result += `👑 GURU TALHA`;

            await bot.editMessageText(
                result,
                {
                    chat_id: chatId,
                    message_id: msg1.message_id,
                    disable_web_page_preview: true
                }
            );
        } else {
            await bot.editMessageText(
                `❌ No results found for "${query}"\n\nTry different keywords.`,
                {
                    chat_id: chatId,
                    message_id: msg1.message_id
                }
            );
        }
    } catch (error) {
        await bot.sendMessage(
            chatId,
            `❌ Music search error: ${error.message}`
        );
    }
}

// ============================================================
// /search — Music Search Command
// ============================================================

bot.onText(/\/search (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const query = match[1].trim();
    
    const joined = await checkUserJoined(msg.from.id);
    if (!joined) {
        await sendJoinRequired(chatId);
        return;
    }

    await handleMusicSearch(chatId, query);
});

// ============================================================
// HEALTH CHECK
// ============================================================

app.get('/', (req, res) => {
    res.json({
        status: 'online',
        bot: 'running',
        author: 'GURU TALHA',
        stats: stats,
        runtime: getRuntime(),
        timestamp: new Date().toISOString()
    });
});

// ============================================================
// START SERVER
// ============================================================

app.listen(PORT, () => {
    console.log(`🚀 GURU MEDIA DOWNLOADER running on port ${PORT}`);
    console.log(`👑 Powered by GURU TALHA`);
    console.log(`📡 Bot: @${BOT_TOKEN.substring(0, 10)}...`);
});

// ============================================================
// ERROR HANDLING
// ============================================================

process.on('uncaughtException', (error) => {
    console.log(`❌ Uncaught: ${error.message}`);
});

process.on('unhandledRejection', (error) => {
    console.log(`❌ Unhandled: ${error}`);
});  chatId,
                `ℹ️ GURU MEDIA DOWNLOADER — Help\n\n` +
                `📌 How to Use:\n` +
                `1. Send a video link from any platform\n` +
                `2. Bot will auto-detect and download\n\n` +
                `📱 Supported Platforms:\n` +
                `• TikTok\n` +
                `• Instagram\n` +
                `• YouTube\n` +
                `• Facebook\n` +
                `• Pinterest\n\n` +
                `🎵 Music Search:\n` +
                `/search (song name)\n\n` +
                `👑 GURU TALHA`
            );
            break;
        }

        default:
            await bot.sendMessage(chatId, '❌ Unknown option');
    }
});

// ============================================================
// HANDLE VIDEO LINKS
// ============================================================

bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text = msg.text;

    if (!text || text.startsWith('/')) return;

    const joined = await checkUserJoined(userId);
    if (!joined) {
        await sendJoinRequired(chatId);
        return;
    }

    const urlPattern = /(https?:\/\/[^\s]+)/g;
    const urls = text.match(urlPattern);

    if (!urls) {
        if (text.toLowerCase().startsWith('search ') || text.toLowerCase().startsWith('/search ')) {
            const query = text.replace(/^\/?search\s+/i, '').trim();
            await handleMusicSearch(chatId, query);
            return;
        }

        await bot.sendMessage(
            chatId,
            `❌ Please send a valid video link.\n\n` +
            `Supported platforms:\n` +
            `• TikTok\n` +
            `• Instagram\n` +
            `• YouTube\n` +
            `• Facebook\n` +
            `• Pinterest`
        );
        return;
    }

    const url = urls[0];
    const msg1 = await bot.sendMessage(
        chatId,
        `🔄 Downloading video...\n\n` +
        `🔗 ${url}\n\n` +
        `⏳ Please wait...`
    );

    try {
        const result = await downloadVideo(url);

        if (result.success && result.url) {
            if (users[userId]) {
                users[userId].downloads = (users[userId].downloads || 0) + 1;
            }
            stats.totalDownloads++;

            await bot.sendVideo(chatId, result.url, {
                caption: `✅ Download Complete!\n\n` +
                        `📥 Platform: Auto-Detected\n` +
                        `🎬 Title: ${result.title || 'Video'}\n\n` +
                        `👑 GURU TALHA`
            });

            await bot.deleteMessage(chatId, msg1.message_id);
        } else {
            await bot.editMessageText(
                `❌ Download Failed\n\n` +
                `Could not download video from this link.\n\n` +
                `🔄 Try:\n` +
                `• Check if link is correct\n` +
                `• Try another platform\n` +
                `• Use /help for support\n\n` +
                `👑 GURU TALHA`,
                {
                    chat_id: chatId,
                    message_id: msg1.message_id
                }
            );
        }
    } catch (error) {
        await bot.editMessageText(
            `❌ Error\n\n` +
            `Something went wrong: ${error.message}\n\n` +
            `👑 GURU TALHA`,
            {
                chat_id: chatId,
                message_id: msg1.message_id
            }
        );
    }
});

// ============================================================
// MUSIC SEARCH
// ============================================================

async function handleMusicSearch(chatId, query) {
    try {
        const msg1 = await bot.sendMessage(
            chatId,
            `🎵 Searching for: ${query}\n⏳ Please wait...`
        );

        const response = await axios.get(
            `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=5`
        );

        if (response.data && response.data.data && response.data.data.length > 0) {
            let result = `🎵 Search Results for: ${query}\n\n`;
            for (let i = 0; i < Math.min(response.data.data.length, 5); i++) {
                const track = response.data.data[i];
                result += `${i+1}. ${track.title} — ${track.artist.name}\n`;
                result += `   🎧 Listen: ${track.link}\n\n`;
            }
            result += `👑 GURU TALHA`;

            await bot.editMessageText(
                result,
                {
                    chat_id: chatId,
                    message_id: msg1.message_id,
                    disable_web_page_preview: true
                }
            );
        } else {
            await bot.editMessageText(
                `❌ No results found for "${query}"\n\nTry different keywords.`,
                {
                    chat_id: chatId,
                    message_id: msg1.message_id
                }
            );
        }
    } catch (error) {
        await bot.sendMessage(
            chatId,
            `❌ Music search error: ${error.message}`
        );
    }
}

// ============================================================
// /search — Music Search Command
// ============================================================

bot.onText(/\/search (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const query = match[1].trim();
    
    const joined = await checkUserJoined(msg.from.id);
    if (!joined) {
        await sendJoinRequired(chatId);
        return;
    }

    await handleMusicSearch(chatId, query);
});

// ============================================================
// HEALTH CHECK
// ============================================================

app.get('/', (req, res) => {
    res.json({
        status: 'online',
        bot: 'running',
        author: 'GURU TALHA',
        stats: stats,
        runtime: getRuntime(),
        timestamp: new Date().toISOString()
    });
});

// ============================================================
// START SERVER
// ============================================================

app.listen(PORT, () => {
    console.log(`🚀 GURU MEDIA DOWNLOADER running on port ${PORT}`);
    console.log(`👑 Powered by GURU TALHA`);
    console.log(`📡 Bot: @${BOT_TOKEN.substring(0, 10)}...`);
});

// ============================================================
// ERROR HANDLING
// ============================================================

process.on('uncaughtException', (error) => {
    console.log(`❌ Uncaught: ${error.message}`);
});

process.on('unhandledRejection', (error) => {
    console.log(`❌ Unhandled: ${error}`);
});
