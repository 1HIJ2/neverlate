import { useState, useRef, useEffect } from "react";
import { useSendChatMessage } from "@workspace/api-client-react";
import { Send, Bot, User, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "ai";
  content: string;
  suggestions?: string[];
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const chatMutation = useSendChatMessage({
    mutation: {
      onSuccess: (data) => {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: "ai",
            content: data.reply,
            suggestions: data.suggestions,
          },
        ]);
      },
      onError: () => {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: "ai",
            content: "Sorry, I'm having trouble connecting to my neural net right now. Please try again later.",
          },
        ]);
      }
    }
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;
    
    const newUserMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
    };
    
    setMessages((prev) => [...prev, newUserMsg]);
    setInput("");
    
    chatMutation.mutate({
      data: { message: text }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(input);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] md:h-[calc(100vh-8rem)]">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Study Chat</h1>
        <p className="text-muted-foreground mt-1">Get advice on how to tackle your workload.</p>
      </div>

      <Card className="flex flex-col flex-1 mt-6 overflow-hidden border bg-card/50 shadow-sm">
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-20">
              <div className="bg-primary/10 p-4 rounded-full mb-4">
                <Bot className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold mb-2">NEVERLATE.AI Assistant</h2>
              <p className="text-muted-foreground max-w-md">
                I can help you break down large assignments, estimate how long tasks will take, or figure out how to start when you're feeling overwhelmed.
              </p>
              <div className="mt-8 flex flex-col gap-2 w-full max-w-sm">
                <Button variant="outline" className="justify-start text-left" onClick={() => handleSend("How should I prioritize my assignments for this week?")}>
                  <Sparkles className="mr-2 h-4 w-4 text-primary" />
                  "How should I prioritize my assignments?"
                </Button>
                <Button variant="outline" className="justify-start text-left" onClick={() => handleSend("I have a 10-page paper due in 3 days. Help me plan.")}>
                  <Sparkles className="mr-2 h-4 w-4 text-primary" />
                  "I have a 10-page paper due in 3 days. Help!"
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex max-w-[85%] animate-in slide-in-from-bottom-2 fade-in duration-300",
                    msg.role === "user" ? "ml-auto flex-row-reverse" : ""
                  )}
                >
                  <div
                    className={cn(
                      "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
                      msg.role === "user" ? "bg-primary text-primary-foreground ml-3" : "bg-secondary text-secondary-foreground mr-3"
                    )}
                  >
                    {msg.role === "user" ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <div
                      className={cn(
                        "p-3 rounded-2xl",
                        msg.role === "user" 
                          ? "bg-primary text-primary-foreground rounded-tr-sm" 
                          : "bg-muted text-foreground rounded-tl-sm border"
                      )}
                    >
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                    </div>
                    
                    {msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-1">
                        {msg.suggestions.map((suggestion, i) => (
                          <button
                            key={i}
                            onClick={() => handleSend(suggestion)}
                            className="text-xs px-3 py-1.5 rounded-full bg-background border border-primary/20 text-primary hover:bg-primary/5 transition-colors text-left"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {chatMutation.isPending && (
                <div className="flex max-w-[85%]">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary text-secondary-foreground mr-3 flex items-center justify-center">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div className="p-3 rounded-2xl bg-muted rounded-tl-sm border flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        <div className="p-4 bg-background border-t">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask for study advice or planning help..."
              className="flex-1"
              disabled={chatMutation.isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              disabled={!input.trim() || chatMutation.isPending}
              className={cn("transition-all", input.trim() ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted")}
            >
              {chatMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
