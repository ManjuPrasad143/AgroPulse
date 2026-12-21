"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Loader2,
  MessageCircle,
  Mic,
  Send,
  Volume2,
  X,
} from "lucide-react";

import { Button } from "~/components/ui/button";
import { api } from "~/trpc/react";
import { useLanguage } from "~/providers/language-provider";
import type { Locale } from "~/i18n";

type RecognitionResult = ArrayLike<{ transcript: string }>;

interface RecognitionEvent extends Event {
  results: ArrayLike<RecognitionResult>;
}

interface RecognitionErrorEvent extends Event {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  }
}

const speechLanguages: Record<Locale, string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
  gu: "gu-IN",
  pa: "pa-IN",
  ta: "ta-IN",
  te: "te-IN",
  kn: "kn-IN",
  bn: "bn-IN",
  ml: "ml-IN",
};

const copy: Record<
  Locale,
  {
    title: string;
    intro: string;
    placeholder: string;
    send: string;
    speak: string;
    stop: string;
    listen: string;
    context: string;
    unsupported: string;
  }
> = {
  en: {
    title: "Farmer assistant",
    intro:
      "Ask about crops, symptoms, prices, or farming. Replies use your selected language.",
    placeholder: "Type or speak your farming question…",
    send: "Send",
    speak: "Read answer aloud",
    stop: "Stop listening",
    listen: "Ask by voice",
    context: "Using your saved farm details",
    unsupported:
      "Voice input is not supported in this browser. You can type instead.",
  },
  hi: {
    title: "किसान सहायक",
    intro:
      "फसल, लक्षण, कीमत या खेती के बारे में पूछें। जवाब आपकी चुनी हुई भाषा में होंगे।",
    placeholder: "अपना खेती का सवाल लिखें या बोलें…",
    send: "भेजें",
    speak: "जवाब सुनें",
    stop: "सुनना रोकें",
    listen: "बोलकर पूछें",
    context: "आपकी सहेजी गई खेती की जानकारी का उपयोग हो रहा है",
    unsupported:
      "इस ब्राउज़र में आवाज़ से लिखना उपलब्ध नहीं है। आप टाइप कर सकते हैं।",
  },
  mr: {
    title: "शेतकरी सहाय्यक",
    intro:
      "पीक, लक्षणे, भाव किंवा शेतीबद्दल विचारा. उत्तर निवडलेल्या भाषेत मिळेल.",
    placeholder: "तुमचा शेतीचा प्रश्न टाइप करा किंवा बोला…",
    send: "पाठवा",
    speak: "उत्तर ऐका",
    stop: "ऐकणे थांबवा",
    listen: "बोलून विचारा",
    context: "तुमच्या जतन केलेल्या शेतीच्या माहितीचा वापर",
    unsupported: "या ब्राउझरमध्ये आवाज ओळख उपलब्ध नाही. तुम्ही टाइप करू शकता.",
  },
  gu: {
    title: "ખેડૂત સહાયક",
    intro:
      "પાક, લક્ષણો, ભાવ અથવા ખેતી વિશે પૂછો. જવાબ તમારી પસંદની ભાષામાં મળશે.",
    placeholder: "તમારો ખેતીનો પ્રશ્ન લખો અથવા બોલો…",
    send: "મોકલો",
    speak: "જવાબ સાંભળો",
    stop: "સાંભળવાનું રોકો",
    listen: "અવાજથી પૂછો",
    context: "તમારી સાચવેલી ખેતીની વિગતોનો ઉપયોગ થાય છે",
    unsupported: "આ બ્રાઉઝરમાં અવાજ ઓળખ ઉપલબ્ધ નથી. તમે લખી શકો છો.",
  },
  pa: {
    title: "ਕਿਸਾਨ ਸਹਾਇਕ",
    intro:
      "ਫਸਲ, ਲੱਛਣ, ਭਾਅ ਜਾਂ ਖੇਤੀ ਬਾਰੇ ਪੁੱਛੋ। ਜਵਾਬ ਤੁਹਾਡੀ ਚੁਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਮਿਲੇਗਾ।",
    placeholder: "ਆਪਣਾ ਖੇਤੀ ਦਾ ਸਵਾਲ ਲਿਖੋ ਜਾਂ ਬੋਲੋ…",
    send: "ਭੇਜੋ",
    speak: "ਜਵਾਬ ਸੁਣੋ",
    stop: "ਸੁਣਨਾ ਰੋਕੋ",
    listen: "ਬੋਲ ਕੇ ਪੁੱਛੋ",
    context: "ਤੁਹਾਡੇ ਸੰਭਾਲੇ ਖੇਤੀ ਵੇਰਵੇ ਵਰਤੇ ਜਾ ਰਹੇ ਹਨ",
    unsupported: "ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਆਵਾਜ਼ ਪਛਾਣ ਉਪਲਬਧ ਨਹੀਂ। ਤੁਸੀਂ ਲਿਖ ਸਕਦੇ ਹੋ।",
  },
  ta: {
    title: "விவசாயி உதவியாளர்",
    intro:
      "பயிர், அறிகுறி, விலை அல்லது விவசாயம் பற்றி கேளுங்கள். தேர்ந்த மொழியில் பதில் வரும்.",
    placeholder: "உங்கள் விவசாயக் கேள்வியை எழுதவும் அல்லது பேசவும்…",
    send: "அனுப்பு",
    speak: "பதிலைக் கேள்",
    stop: "கேட்பதை நிறுத்து",
    listen: "குரலில் கேள்",
    context: "சேமித்த பண்ணை விவரங்கள் பயன்படுத்தப்படுகின்றன",
    unsupported:
      "இந்த உலாவியில் குரல் உள்ளீடு இல்லை. நீங்கள் தட்டச்சு செய்யலாம்.",
  },
  te: {
    title: "రైతు సహాయకుడు",
    intro:
      "పంట, లక్షణాలు, ధరలు లేదా వ్యవసాయం గురించి అడగండి. ఎంచుకున్న భాషలో సమాధానం వస్తుంది.",
    placeholder: "మీ వ్యవసాయ ప్రశ్నను టైప్ చేయండి లేదా మాట్లాడండి…",
    send: "పంపండి",
    speak: "సమాధానం వినండి",
    stop: "వినడం ఆపండి",
    listen: "వాయిస్‌తో అడగండి",
    context: "మీరు సేవ్ చేసిన వ్యవసాయ వివరాలు ఉపయోగంలో ఉన్నాయి",
    unsupported: "ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ లేదు. మీరు టైప్ చేయవచ్చు.",
  },
  kn: {
    title: "ರೈತ ಸಹಾಯಕ",
    intro:
      "ಬೆಳೆ, ಲಕ್ಷಣ, ಬೆಲೆ ಅಥವಾ ಕೃಷಿ ಬಗ್ಗೆ ಕೇಳಿ. ಆಯ್ಕೆ ಮಾಡಿದ ಭಾಷೆಯಲ್ಲಿ ಉತ್ತರ ಸಿಗುತ್ತದೆ.",
    placeholder: "ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮಾತನಾಡಿ…",
    send: "ಕಳುಹಿಸಿ",
    speak: "ಉತ್ತರ ಕೇಳಿ",
    stop: "ಕೇಳುವುದನ್ನು ನಿಲ್ಲಿಸಿ",
    listen: "ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ",
    context: "ನೀವು ಉಳಿಸಿದ ಕೃಷಿ ವಿವರಗಳನ್ನು ಬಳಸಲಾಗುತ್ತಿದೆ",
    unsupported:
      "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ. ನೀವು ಟೈಪ್ ಮಾಡಬಹುದು.",
  },
  bn: {
    title: "কৃষক সহায়ক",
    intro:
      "ফসল, লক্ষণ, দাম বা চাষ সম্পর্কে জিজ্ঞাসা করুন। নির্বাচিত ভাষায় উত্তর পাবেন।",
    placeholder: "আপনার কৃষি প্রশ্ন লিখুন বা বলুন…",
    send: "পাঠান",
    speak: "উত্তর শুনুন",
    stop: "শোনা বন্ধ করুন",
    listen: "কথা বলে জিজ্ঞাসা করুন",
    context: "আপনার সংরক্ষিত কৃষি তথ্য ব্যবহার করা হচ্ছে",
    unsupported: "এই ব্রাউজারে ভয়েস ইনপুট নেই। আপনি টাইপ করতে পারেন।",
  },
  ml: {
    title: "കർഷക സഹായി",
    intro:
      "വിള, ലക്ഷണങ്ങൾ, വില അല്ലെങ്കിൽ കൃഷിയെക്കുറിച്ച് ചോദിക്കൂ. തിരഞ്ഞെടുത്ത ഭാഷയിൽ മറുപടി ലഭിക്കും.",
    placeholder: "നിങ്ങളുടെ കൃഷി ചോദ്യം ടൈപ്പ് ചെയ്യുകയോ പറയുകയോ ചെയ്യൂ…",
    send: "അയയ്ക്കുക",
    speak: "മറുപടി കേൾക്കുക",
    stop: "കേൾക്കുന്നത് നിർത്തുക",
    listen: "ശബ്ദത്തിൽ ചോദിക്കുക",
    context: "നിങ്ങൾ സംരക്ഷിച്ച കൃഷി വിവരങ്ങൾ ഉപയോഗിക്കുന്നു",
    unsupported:
      "ഈ ബ്രൗസറിൽ ശബ്ദ ഇൻപുട്ട് ലഭ്യമല്ല. നിങ്ങൾക്ക് ടൈപ്പ് ചെയ്യാം.",
  },
};

export function FarmerAIChat() {
  const { locale } = useLanguage();
  const labels = copy[locale];
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [exchanges, setExchanges] = useState<
    Array<{
      id: string;
      question: string;
      answer: string;
      locale: string;
      createdAt: Date;
    }>
  >([]);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const utils = api.useUtils();
  const history = api.ai.getChatHistory.useQuery(
    { limit: 30 },
    { enabled: isOpen },
  );
  const context = api.ai.getFarmerAssistantContext.useQuery(undefined, {
    enabled: isOpen,
  });
  const chat = api.ai.chat.useMutation({
    onSuccess: async ({ exchange }) => {
      setExchanges((current) => [...current, exchange].slice(-30));
      setPendingQuestion("");
      await utils.ai.getChatHistory.invalidate();
    },
    onError: () => setPendingQuestion(""),
  });

  useEffect(() => {
    if (history.data) setExchanges(history.data);
  }, [history.data]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [exchanges, pendingQuestion, isOpen]);

  useEffect(
    () => () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    },
    [],
  );

  const submitMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = message.trim();
    if (!question || chat.isPending) return;

    setPendingQuestion(question);
    setVoiceError("");
    try {
      await chat.mutateAsync({ message: question, locale });
      setMessage("");
    } catch {
      // The mutation error is rendered below; keep the question available for retry.
      setPendingQuestion("");
    }
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError(labels.unsupported);
      return;
    }

    setVoiceError("");
    const recognition = new Recognition();
    recognition.lang = speechLanguages[locale];
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      const transcript = result?.[0]?.transcript.trim();
      if (transcript) {
        setMessage((current) =>
          [current.trim(), transcript].filter(Boolean).join(" "),
        );
      }
    };
    recognition.onerror = (event) => {
      setVoiceError(`Voice input failed: ${event.error}`);
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const speakAnswer = (answer: string, answerLocale: string) => {
    if (!("speechSynthesis" in window)) {
      setVoiceError(labels.unsupported);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(answer);
    utterance.lang =
      speechLanguages[answerLocale as Locale] ?? speechLanguages[locale];
    window.speechSynthesis.speak(utterance);
  };

  return (
    <>
      {isOpen && (
        <section
          aria-label={labels.title}
          className="fixed right-4 bottom-20 z-[70] flex h-[min(680px,75vh)] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-xl border bg-white shadow-2xl sm:right-6"
        >
          <header className="flex items-center justify-between bg-green-700 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <div>
                <h2 className="font-semibold">{labels.title}</h2>
                <p className="text-xs text-green-100">{labels.intro}</p>
              </div>
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Close farmer assistant"
              className="text-white hover:bg-green-600 hover:text-white"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </header>

          <div className="border-b bg-green-50 px-4 py-2 text-xs text-green-900">
            <p className="font-medium">{labels.context}</p>
            {context.data ? (
              <p className="mt-1 text-green-800">
                {[
                  context.data.location,
                  context.data.farmSizeAcres
                    ? `${context.data.farmSizeAcres} acres`
                    : undefined,
                  context.data.crops.length
                    ? context.data.crops.join(", ")
                    : undefined,
                ]
                  .filter(Boolean)
                  .join(" · ") || "No farm details saved yet"}
              </p>
            ) : context.error ? (
              <p className="mt-1 text-red-700">{context.error.message}</p>
            ) : (
              <p className="mt-1 text-green-800">Loading saved details…</p>
            )}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {history.isLoading && exchanges.length === 0 && (
              <p className="text-muted-foreground text-sm">
                Loading saved chat…
              </p>
            )}
            {history.error && (
              <p role="alert" className="text-sm text-red-700">
                Could not load saved chat: {history.error.message}
              </p>
            )}
            {exchanges.map((exchange) => (
              <div key={exchange.id} className="space-y-2">
                <p className="ml-8 rounded-lg bg-green-100 p-3 text-sm text-green-950">
                  {exchange.question}
                </p>
                <div className="flex items-start gap-2">
                  <Bot className="mt-2 h-4 w-4 shrink-0 text-green-700" />
                  <div className="min-w-0 flex-1 rounded-lg bg-gray-100 p-3 text-sm text-gray-900">
                    <p className="whitespace-pre-wrap">{exchange.answer}</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="mt-1 h-7 px-2"
                      onClick={() =>
                        speakAnswer(exchange.answer, exchange.locale)
                      }
                    >
                      <Volume2 className="mr-1 h-3.5 w-3.5" />
                      {labels.speak}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            {pendingQuestion && (
              <div className="space-y-2">
                <p className="ml-8 rounded-lg bg-green-100 p-3 text-sm text-green-950">
                  {pendingQuestion}
                </p>
                {chat.isPending && (
                  <p className="text-muted-foreground flex items-center gap-2 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Thinking…
                  </p>
                )}
              </div>
            )}
            {chat.error && (
              <p
                role="alert"
                className="rounded-md bg-red-50 p-2 text-sm text-red-700"
              >
                Assistant could not reply: {chat.error.message}
              </p>
            )}
            {voiceError && (
              <p role="status" className="text-sm text-amber-700">
                {voiceError}
              </p>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={submitMessage}
            className="flex items-end gap-2 border-t p-3"
          >
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={labels.placeholder}
              aria-label={labels.placeholder}
              maxLength={2000}
              rows={2}
              className="min-h-11 flex-1 resize-none rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-green-700"
            />
            <Button
              type="button"
              size="icon"
              variant={isListening ? "destructive" : "outline"}
              aria-label={isListening ? labels.stop : labels.listen}
              title={isListening ? labels.stop : labels.listen}
              onClick={toggleListening}
            >
              <Mic className="h-4 w-4" />
            </Button>
            <Button
              type="submit"
              size="icon"
              aria-label={labels.send}
              disabled={!message.trim() || chat.isPending}
            >
              {chat.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </section>
      )}

      <Button
        type="button"
        size="icon"
        aria-label={labels.title}
        title={labels.title}
        className="fixed right-4 bottom-4 z-[70] h-14 w-14 rounded-full bg-green-700 shadow-lg hover:bg-green-800 sm:right-6"
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <MessageCircle className="h-6 w-6" />
        )}
      </Button>
    </>
  );
}
