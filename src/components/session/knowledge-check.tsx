import { ListChecks, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Checkbox } from "@/components/ui/checkbox";

function VoiceCheck({ checklist, onFinish }: { checklist: string[]; onFinish: () => void }) {
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micBlocked, setMicBlocked] = useState(false);
  const [ticked, setTicked] = useState<string[]>([]);
  const recorder = useRef<MediaRecorder | null>(null);

  useEffect(
    () => () => {
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setAudioUrl(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })));
        setRecording(false);
      };
      recorder.current = rec;
      rec.start();
      setAudioUrl(null);
      setRecording(true);
    } catch {
      setMicBlocked(true);
      toast.error("مقدرناش نفتح المايك. اشرح بصوت عالي وعلّم على النقط اللي قلتها.");
    }
  };

  const canFinish = (audioUrl !== null || micBlocked) && !recording;

  return (
    <div className="space-y-4">
      <div className="card-soft flex flex-col items-center gap-3 p-5 text-center">
        <h2 className="text-xl font-black">🎙️ اشرح الموضوع بصوتك</h2>
        <p className="text-sm text-muted-foreground">
          اشرح كأنك بتشرح لصاحبك، وبعدين اسمع نفسك وعلّم على اللي قلته.
        </p>
        {recording ? (
          <button
            type="button"
            onClick={() => recorder.current?.stop()}
            className="flex h-14 items-center gap-2 rounded-full bg-destructive px-6 font-bold text-destructive-foreground"
          >
            <Square className="size-4 fill-current" />
            وقّف التسجيل
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void start()}
            className="flex h-14 items-center gap-2 rounded-full bg-gradient-primary px-6 font-bold text-on-gradient shadow-glow"
          >
            <Mic className="size-5" />
            {audioUrl ? "سجّل تاني" : "ابدأ التسجيل"}
          </button>
        )}
        {recording ? (
          <p className="animate-pulse text-sm font-bold text-destructive" role="status">
            بنسجّل…
          </p>
        ) : null}
        {audioUrl ? <audio controls src={audioUrl} className="w-full" /> : null}
      </div>
      <div className="card-soft p-5">
        <h3 className="font-extrabold">✅ هل ذكرت النقط دي؟</h3>
        <ul className="mt-3 space-y-2">
          {checklist.map((item, i) => (
            <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
              <Checkbox
                id={`check-${i}`}
                className="mt-1"
                checked={ticked.includes(item)}
                onCheckedChange={(v) =>
                  setTicked((t) => (v === true ? [...t, item] : t.filter((x) => x !== item)))
                }
              />
              <label htmlFor={`check-${i}`} className="leading-relaxed" dir="auto">
                {item}
              </label>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm font-bold text-muted-foreground">
          ذكرت {ticked.length} من {checklist.length}
        </p>
      </div>
      <button
        type="button"
        disabled={!canFinish}
        onClick={onFinish}
        className="h-12 w-full rounded-full bg-gradient-primary font-bold text-on-gradient shadow-glow disabled:opacity-50"
      >
        خلّصت الجلسة 🎉
      </button>
    </div>
  );
}

export function KnowledgeCheck({
  checklist,
  onQuizAgain,
  onFinish,
}: {
  checklist: string[];
  onQuizAgain: () => void;
  onFinish: () => void;
}) {
  const [voice, setVoice] = useState(false);
  if (voice) return <VoiceCheck checklist={checklist} onFinish={onFinish} />;
  return (
    <div className="space-y-4">
      <div className="text-center">
        <h2 className="text-2xl font-black">التأكيد الأخير</h2>
        <p className="mt-1 text-muted-foreground">اختار طريقة تتأكد بيها إنك فاهم.</p>
      </div>
      <button
        type="button"
        onClick={onQuizAgain}
        className="card-soft grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-5 text-start hover:border-primary"
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <ListChecks className="size-6" />
        </span>
        <span>
          <span className="block text-lg font-extrabold">اختبر نفسك تاني</span>
          <span className="block text-sm text-muted-foreground">
            نفس الأسئلة بترتيب جديد — حسّن نجومك
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => setVoice(true)}
        className="card-soft grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-5 text-start hover:border-primary"
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <Mic className="size-6" />
        </span>
        <span>
          <span className="block text-lg font-extrabold">اشرح بصوتك</span>
          <span className="block text-sm text-muted-foreground">
            سجّل شرحك وراجعه على قائمة النقط المهمة
          </span>
        </span>
      </button>
    </div>
  );
}
