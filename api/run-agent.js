export default async function handler(req, res) {
  // Cho phép gọi từ giao diện web (GitHub Pages / localhost)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const { room = "Nội dung Fanpage", product = "", taskType = "affiliate_script" } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: "Thiếu biến môi trường GEMINI_API_KEY trên Vercel" });
    }

    const prompt = `Bạn là AI Agent phụ trách "${room}" cho hệ thống bán hàng Affiliate Shopee & Facebook.
Hãy tạo nhanh một kết quả thực tế, ngắn gọn bằng tiếng Việt theo dạng JSON thuần (không dùng markdown \`\`\`):
- Sản phẩm / chủ đề: ${product || "Đồ gia dụng tiện ích / thời trang hot trend"}
- Loại tác vụ: ${taskType}

Trả về đúng cấu trúc JSON:
{
  "title": "Tiêu đề ngắn gọn (tối đa 8 từ)",
  "hook": "Câu mở đầu video 3 giây đầu gây chú ý",
  "script": "Kịch bản video ngắn 15-30 giây tự nhiên, dễ đọc voice",
  "caption": "Caption đăng Facebook Reels / Shopee Video kèm 3-5 hashtag"
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.7
          }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Lỗi gọi Gemini API"
      });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = {
        title: `Kết quả từ ${room}`,
        hook: "",
        script: rawText,
        caption: ""
      };
    }

    return res.status(200).json({
      ok: true,
      room,
      result: parsed
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Lỗi hệ thống" });
  }
}
