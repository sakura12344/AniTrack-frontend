import { useState, useRef, useEffect } from "react"
import AnimeDetailLink from "../../components/AnimeDetailLink.jsx"

/* ------------------------------------------------------------------ */
/*  Mock Data                                                          */
/* ------------------------------------------------------------------ */
const MOCK_SUGGESTIONS = [
  "推荐几部治愈系的日常番",
  "有没有类似《进击的巨人》的热血番",
  "2024年有哪些值得追的新番",
  "推荐一些悬疑推理类的动漫",
  "适合周末一口气看完的短番",
  "有什么催泪向的神作推荐吗",
]

const MOCK_WELCOME_MESSAGES = [
  {
    id: "welcome",
    role: "assistant",
    content:
      "你好！我是你的动漫推荐助手。告诉我你喜欢的类型、风格或某部动漫，我就能为你推荐合适的作品。也可以直接点击下方的快捷提问哦~",
  },
]

const MOCK_RESPONSES = [
  {
    trigger: "治愈",
    content: `根据你的喜好，我为你推荐以下几部治愈系日常番：

**《紫罗兰永恒花园》** — 画面精美，情感细腻，每一集都是一封温暖人心的信。

**《摇曳露营△》** — 轻松惬意的露营日常，配上美食和美景，看完心情会变好。

**《夏目友人帐》** — 经典治愈神作，人与妖怪之间的温情故事，适合慢慢品味。

**《白兔糖》** — 大叔与小女孩的温馨日常，朴实而动人。`,
    animeIds: [101280, 98449, 5204, 10197],
  },
  {
    trigger: "热血",
    content: `如果你喜欢《进击的巨人》这类热血番，以下几部应该会很对你的胃口：

**《咒术回战》** — 现代都市背景下的咒术战斗，节奏紧凑，打斗场面一流。

**《鬼灭之刃》** — 精美的画面加上燃爆的战斗，现象级热血番。

**《我的英雄学院》** — 经典的少年热血成长故事，角色魅力十足。

**《电锯人》** — 风格独特的黑暗热血番，剧情出人意料。`,
    animeIds: [113415, 101922, 100166, 116060],
  },
  {
    trigger: "新番",
    content: `2024年这几部新番口碑相当不错，值得追：

**《我独自升级》** — 爽文改编，制作精良，男主成长线非常过瘾。

**《迷宫饭》** — 将美食与冒险完美结合，设定有趣，角色讨喜。

**《胆大党》** — 科幻+超自然+喜剧，风格独特，本季黑马。

**《芙莉莲》续作消息** — 第一季封神，后续作品值得期待。`,
    animeIds: [162804, 156114, 166873, 151807],
  },
  {
    trigger: "悬疑",
    content: `悬疑推理类动漫推荐，每一部都让你欲罢不能：

**《死亡笔记》** — 经典中的经典，夜神月与L的智力对决。

**《命运石之门》** — 时间穿越题材的巅峰之作，前期慢热后期封神。

**《夏日重现》** — 轮回悬疑，剧情环环相扣，节奏把控极佳。

**《异度侵入》** — 原创悬疑佳作，设定新颖，推理与科幻结合。`,
    animeIds: [1535, 9253, 131146, 112609],
  },
  {
    trigger: "短番",
    content: `适合周末一口气看完的精品短番：

**《奇巧计程车》** — 13集，悬疑群像剧，剧本扎实，结局震撼。

**《赛博朋克：边缘行者》** — 10集，网飞出品，视觉盛宴，情感冲击强。

**《四畳半神话大系》** — 11集，汤浅政明风格，独特的青春物语。

**《恶魔人 Crybaby》** — 10集，风格强烈，发人深省。`,
    animeIds: [128547, 120120, 7785, 99423],
  },
  {
    trigger: "催泪",
    content: `准备好纸巾，这几部催泪神作不容错过：

**《CLANNAD ～After Story～》** — 催泪番的巅峰，亲情与爱情的深刻描绘。

**《未闻花名》** — 童年好友的重逢与告别，温柔而悲伤。

**《可塑性记忆》** — 关于记忆与离别的故事， bittersweet 的感动。

**《朝花夕誓》** — 离别之朝束起约定之花，母爱与成长的催泪物语。`,
    animeIds: [2167, 9989, 20781, 100749],
  },
]

const MOCK_ANIME_CARDS = {
  101280: {
    id: 101280,
    title: "紫罗兰永恒花园",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b21718-1.jpg",
    score: 8.7,
    genres: ["剧情", "奇幻", "治愈"],
  },
  98449: {
    id: 98449,
    title: "摇曳露营△",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b98449-1.jpg",
    score: 8.4,
    genres: ["日常", "治愈", "喜剧"],
  },
  5204: {
    id: 5204,
    title: "夏目友人帐",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b5204-1.jpg",
    score: 8.6,
    genres: ["治愈", "超自然", "剧情"],
  },
  10197: {
    id: 10197,
    title: "白兔糖",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b10197-1.jpg",
    score: 8.4,
    genres: ["日常", "治愈", "剧情"],
  },
  113415: {
    id: 113415,
    title: "咒术回战",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b113415-1.jpg",
    score: 8.6,
    genres: ["动作", "超自然", "黑暗奇幻"],
  },
  101922: {
    id: 101922,
    title: "鬼灭之刃",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b101922-1.jpg",
    score: 8.6,
    genres: ["动作", "奇幻", "历史"],
  },
  100166: {
    id: 100166,
    title: "我的英雄学院",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b100166-1.jpg",
    score: 7.9,
    genres: ["动作", "喜剧", "超能力"],
  },
  116060: {
    id: 116060,
    title: "电锯人",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b116060-1.jpg",
    score: 8.5,
    genres: ["动作", "超自然", "恐怖"],
  },
  162804: {
    id: 162804,
    title: "我独自升级",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b166710-1.jpg",
    score: 8.2,
    genres: ["动作", "奇幻", "冒险"],
  },
  156114: {
    id: 156114,
    title: "迷宫饭",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b153518-2.jpg",
    score: 8.7,
    genres: ["奇幻", "喜剧", "冒险"],
  },
  166873: {
    id: 166873,
    title: "胆大党",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b171025-1.jpg",
    score: 8.4,
    genres: ["科幻", "超自然", "喜剧"],
  },
  151807: {
    id: 151807,
    title: "葬送的芙莉莲",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b154587-4.jpg",
    score: 9.2,
    genres: ["奇幻", "冒险", "剧情"],
  },
  1535: {
    id: 1535,
    title: "死亡笔记",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b1535-4.jpg",
    score: 8.7,
    genres: ["悬疑", "心理", "超自然"],
  },
  9253: {
    id: 9253,
    title: "命运石之门",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b9253-1.jpg",
    score: 9.1,
    genres: ["科幻", "悬疑", "剧情"],
  },
  131146: {
    id: 131146,
    title: "夏日重现",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b131146-1.jpg",
    score: 8.5,
    genres: ["悬疑", "超自然", "剧情"],
  },
  112609: {
    id: 112609,
    title: "异度侵入",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b112609-1.jpg",
    score: 8.2,
    genres: ["科幻", "悬疑", "心理"],
  },
  128547: {
    id: 128547,
    title: "奇巧计程车",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b128547-1.jpg",
    score: 8.7,
    genres: ["悬疑", "剧情", "动物"],
  },
  120120: {
    id: 120120,
    title: "赛博朋克：边缘行者",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b120120-1.jpg",
    score: 8.7,
    genres: ["科幻", "动作", "剧情"],
  },
  7785: {
    id: 7785,
    title: "四畳半神话大系",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b7785-1.jpg",
    score: 8.5,
    genres: ["喜剧", "心理", "青春"],
  },
  99423: {
    id: 99423,
    title: "恶魔人 Crybaby",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b99423-1.jpg",
    score: 7.8,
    genres: ["恐怖", "超自然", "动作"],
  },
  2167: {
    id: 2167,
    title: "CLANNAD ～After Story～",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b2167-1.jpg",
    score: 9.0,
    genres: ["剧情", "恋爱", "超自然"],
  },
  9989: {
    id: 9989,
    title: "未闻花名",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b9989-1.jpg",
    score: 8.2,
    genres: ["剧情", "超自然", "青春"],
  },
  20781: {
    id: 20781,
    title: "可塑性记忆",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b20781-1.jpg",
    score: 7.9,
    genres: ["剧情", "科幻", "恋爱"],
  },
  100749: {
    id: 100749,
    title: "朝花夕誓",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b100749-1.jpg",
    score: 8.4,
    genres: ["剧情", "奇幻", "青春"],
  },
}

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */
function SparkleIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.364-6.364-1.414 1.414M7.05 16.95l-1.414 1.414m12.728 0-1.414-1.414M7.05 7.05 5.636 5.636" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function SendIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m22 2-7 20-4-9-9-4 20-7z" />
      <path d="M22 2 11 13" />
    </svg>
  )
}

function UserIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}

function BotIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </svg>
  )
}

function StarIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

function FilmIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M7 3v18" />
      <path d="M17 3v18" />
      <path d="M3 7.5h4" />
      <path d="M3 12h18" />
      <path d="M3 16.5h4" />
      <path d="M17 7.5h4" />
      <path d="M17 16.5h4" />
    </svg>
  )
}

function LoaderIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Components                                                         */
/* ------------------------------------------------------------------ */
function AnimeMiniCard({ anime }) {
  const [imgError, setImgError] = useState(false)

  return (
    <AnimeDetailLink
      animeId={anime.id}
      className="group flex items-center gap-3 p-2.5 rounded-xl bg-white border border-[#e2e8f0] hover:border-sky-200 hover:shadow-sm transition-all duration-200 cursor-pointer"
    >
      <div className="w-12 h-16 rounded-lg bg-sky-100 overflow-hidden shrink-0">
        {!imgError ? (
          <img
            src={anime.cover}
            alt={anime.title}
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-sky-300">
            <FilmIcon className="w-5 h-5" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[#0f172a] truncate group-hover:text-sky-600 transition-colors duration-150">
          {anime.title}
        </p>
        <div className="flex items-center gap-1.5 mt-1">
          <StarIcon className="w-3 h-3 text-amber-400" />
          <span className="text-xs text-[#64748b]">{anime.score}</span>
        </div>
        <div className="flex items-center gap-1 mt-1 flex-wrap">
          {anime.genres.slice(0, 2).map((g, i) => (
            <span
              key={i}
              className="text-[10px] px-1.5 py-0.5 bg-[#f1f5f9] text-[#64748b] rounded"
            >
              {g}
            </span>
          ))}
        </div>
      </div>
    </AnimeDetailLink>
  )
}

function ChatMessage({ message }) {
  const isUser = message.role === "user"

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar */}
      <div
        className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser ? "bg-sky-100" : "bg-sky-500"
        }`}
      >
        {isUser ? (
          <UserIcon className="w-4 h-4 text-sky-600" />
        ) : (
          <BotIcon className="w-4 h-4 text-white" />
        )}
      </div>

      {/* Bubble */}
      <div
        className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 ${
          isUser
            ? "bg-sky-500 text-white rounded-br-md"
            : "bg-white border border-[#e2e8f0] text-[#0f172a] rounded-bl-md"
        }`}
      >
        <div className="text-sm leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>

        {/* Anime Cards */}
        {message.animeIds && message.animeIds.length > 0 && (
          <div className="mt-3 space-y-2">
            {message.animeIds.map((id) => {
              const anime = MOCK_ANIME_CARDS[id]
              if (!anime) return null
              return <AnimeMiniCard key={id} anime={anime} />
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="shrink-0 w-8 h-8 rounded-full bg-sky-500 flex items-center justify-center">
        <BotIcon className="w-4 h-4 text-white" />
      </div>
      <div className="bg-white border border-[#e2e8f0] rounded-2xl rounded-bl-md px-4 py-3">
        <div className="flex items-center gap-1">
          <span
            className="w-2 h-2 rounded-full bg-[#94a3b8] animate-bounce"
            style={{ animationDelay: "0ms" }}
          />
          <span
            className="w-2 h-2 rounded-full bg-[#94a3b8] animate-bounce"
            style={{ animationDelay: "150ms" }}
          />
          <span
            className="w-2 h-2 rounded-full bg-[#94a3b8] animate-bounce"
            style={{ animationDelay: "300ms" }}
          />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */
function AiChat() {
  const [messages, setMessages] = useState(MOCK_WELCOME_MESSAGES)
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isLoading])

  const handleSend = async (text = input) => {
    if (!text.trim() || isLoading) return

    const userMessage = { id: Date.now(), role: "user", content: text.trim() }
    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    // TODO: 替换为真实 AI API 调用
    // const response = await fetchAiResponse(text.trim())

    setTimeout(() => {
      const mockResponse = getMockResponse(text.trim())
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: mockResponse.content,
          animeIds: mockResponse.animeIds,
        },
      ])
      setIsLoading(false)
    }, 1200)
  }

  const getMockResponse = (text) => {
    const lower = text.toLowerCase()
    for (const resp of MOCK_RESPONSES) {
      if (lower.includes(resp.trigger)) {
        return resp
      }
    }
    return {
      content: `收到你的问题："${text}"

目前我还在学习中，暂时只能回答预设的几种推荐类型。你可以试试问我：

• 推荐几部治愈系的日常番
• 有没有类似《进击的巨人》的热血番
• 2024年有哪些值得追的新番
• 推荐一些悬疑推理类的动漫
• 适合周末一口气看完的短番
• 有什么催泪向的神作推荐吗`,
      animeIds: [],
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="max-w-3xl mx-auto h-[calc(100vh-7rem)] flex flex-col">
      {/* Header */}
      <div className="mb-4 shrink-0">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-1 h-7 bg-sky-500 rounded-full" />
          <h1 className="text-2xl font-bold text-[#0f172a] font-display">
            智能荐番
          </h1>
          <SparkleIcon className="w-5 h-5 text-sky-400" />
        </div>
        <p className="text-[#64748b] text-sm">
          与 AI 助手对话，发现你的下一部心动之作
        </p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pr-1 pb-4">
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} />
        ))}
        {isLoading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 1 && !isLoading && (
        <div className="shrink-0 mb-4">
          <p className="text-xs text-[#94a3b8] mb-2">快捷提问</p>
          <div className="flex flex-wrap gap-2">
            {MOCK_SUGGESTIONS.map((suggestion, i) => (
              <button
                key={i}
                onClick={() => handleSend(suggestion)}
                className="px-3 py-1.5 text-sm text-[#475569] bg-white border border-[#e2e8f0] rounded-lg hover:border-sky-200 hover:text-sky-600 hover:bg-sky-50 transition-all duration-150 cursor-pointer"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="shrink-0 bg-white border border-[#e2e8f0] rounded-xl p-3 shadow-sm">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="描述你想看的动漫类型或风格..."
            rows={1}
            className="flex-1 resize-none bg-transparent text-sm text-[#0f172a] placeholder:text-[#94a3b8] outline-none max-h-32 py-2 px-1"
            style={{ minHeight: "24px" }}
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer ${
              input.trim() && !isLoading
                ? "bg-sky-500 text-white hover:bg-sky-600 shadow-sm"
                : "bg-[#f1f5f9] text-[#94a3b8]"
            }`}
          >
            {isLoading ? (
              <LoaderIcon className="w-4 h-4 animate-spin" />
            ) : (
              <SendIcon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default AiChat
