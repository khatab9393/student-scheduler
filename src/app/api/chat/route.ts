import { NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  const body = await req.json()
  const isTr = body.lang === "tr"
  const reply = (en: string, tr: string) =>
    NextResponse.json({ content: [{ text: isTr ? tr : en }] })

  if (!process.env.OPENAI_API_KEY) {
    console.error("[api/chat] OPENAI_API_KEY is not set (check .env.local and restart the dev server)")
    return reply(
      "The AI key is missing on the server. Add OPENAI_API_KEY to .env.local and restart.",
      "Sunucuda yapay zeka anahtarı eksik. .env.local dosyasına OPENAI_API_KEY ekleyip yeniden başlat."
    )
  }

  let response: Response
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        max_tokens: body.max_tokens,
        messages: [{ role: "system", content: body.system }, ...body.messages],
      }),
    })
  } catch (err) {
    console.error("[api/chat] network error:", err)
    return reply(
      "Couldn't reach the AI service. Check your internet connection and try again.",
      "Yapay zeka servisine ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene."
    )
  }

  const data = await response.json().catch(() => ({}))

  if (data.error || !response.ok) {
    // Log the real reason in the terminal so it's visible when debugging
    console.error("[api/chat] OpenAI error:", response.status, data.error)
    const code = data.error?.code || data.error?.type || ""

    if (response.status === 429 && code !== "insufficient_quota") {
      return reply(
        "Too many requests, please wait a few seconds and try again.",
        "Çok fazla istek gönderildi, lütfen birkaç saniye bekleyip tekrar dene."
      )
    }
    if (code === "insufficient_quota") {
      return reply(
        "The OpenAI account behind this app is out of credit. Add billing/credit and try again.",
        "Bu uygulamanın OpenAI hesabında kredi bitti. Kredi ekleyip tekrar dene."
      )
    }
    if (response.status === 401 || code === "invalid_api_key") {
      return reply(
        "The AI key is invalid. Check OPENAI_API_KEY in .env.local (or your Vercel settings).",
        "Yapay zeka anahtarı geçersiz. .env.local (veya Vercel ayarları) içindeki OPENAI_API_KEY değerini kontrol et."
      )
    }
    return reply(
      "The AI service returned an error. Please try again in a moment.",
      "Yapay zeka servisi hata verdi. Biraz sonra tekrar dene."
    )
  }

  // Convert OpenAI format to Anthropic format so AIAssistant.tsx works unchanged
  return NextResponse.json({
    content: [{ text: data.choices?.[0]?.message?.content || (isTr ? "Bir şeyler ters gitti." : "Something went wrong.") }],
  })
}
