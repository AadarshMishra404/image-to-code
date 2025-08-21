import { useState, useRef, useEffect } from "react";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import toast from "react-hot-toast";

interface GenerateFromTextProps {
  doCreateFromText: (text: string) => void;
}

function GenerateFromText({ doCreateFromText }: GenerateFromTextProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isOpen]);

  const handleGenerate = () => {
    if (text.trim() === "") {
      toast.error("Please enter a prompt to generate from");
      return;
    }
    doCreateFromText(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleGenerate();
    }
  };
  // v1 version
 {/* <Button variant="secondary" onClick={() => setIsOpen(true)}>
            Generate from text prompt [BETA]
          </Button> */}
  return (
    <div className="mt-4 flex-row">
      {!isOpen ? (
 <div className="flex justify-center">
  <div className="relative mx-4 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900/60">
    <div className="flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 dark:bg-slate-800">
        📷
      </div>
      <span className="text-lg font-semibold tracking-tight text-slate-700 dark:text-slate-200">
        Add Your Screenshot in the Right
      </span>
    </div>
  </div>
</div>


      ) : (
        
        <>
          <Textarea
            ref={textareaRef}
            rows={2}
            placeholder="A SaaS admin dashboard with charts and user management"
            className="w-full mb-4"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">
              Press Cmd/Ctrl + Enter to generate
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleGenerate}>Generate</Button>
            </div>
          </div>
        </>
      )}
      {/* Added my own style  */}
      <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-10 text-center shadow-md dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
  {/* Icon / Illustration */}
  <div className="mb-6 flex items-center justify-center gap-3 text-5xl">
    <span className="rounded-xl bg-slate-100 px-4 py-2 dark:bg-slate-800">🖼️</span>
    <span className="text-3xl">➡️</span>
    <span className="rounded-xl bg-slate-100 px-4 py-2 dark:bg-slate-800">💻</span>
  </div>

  {/* Title */}
  <h2 className="mb-2 text-2xl font-bold text-slate-800 dark:text-slate-100">
    Screen to Code Generator
  </h2>

  {/* Subtitle */}
  <p className="mb-6 max-w-md text-slate-600 dark:text-slate-400">
    Upload a screenshot, and instantly generate responsive React + Tailwind code.
  </p>

  </div>
</div>

   
  );
}

export default GenerateFromText;
