"use client";

import { useState, useRef, useEffect } from "react";
import { marked } from "marked";
import {
  Send, Bot, Settings, X, Check, Trash2, Save, Edit3, Plus, Search, Paperclip, Mic, 
  Globe, LayoutGrid, ChevronDown, Command, MessageSquare, Copy, Sparkles, Download
} from "lucide-react";

const SUGGESTIONS = [
  "Write an email requesting a deadline extension",
  "Explain quantum computing to a 5-year old",
  "Write a Python script to sort an array",
  "Give me a 3-day itinerary for Tokyo",
  "Summarize the plot of the Matrix",
  "What are some healthy dinner recipes?",
  "How do I start learning React?",
  "Write a short Sci-Fi story about AI",
  "Best way to prepare for an interview?",
  "Translate 'Hello, how are you?' to 5 languages"
];

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  isTyping?: boolean;
}

function AssistantMessageRenderer({ content, isTyping, onComplete, onUpdate }: { content: string, isTyping?: boolean, onComplete: () => void, onUpdate: () => void }) {
  const [html, setHtml] = useState("");
  const [displayedLength, setDisplayedLength] = useState(isTyping ? 0 : content.length);

  useEffect(() => {
    if (isTyping && displayedLength < content.length) {
       const charsPerTick = Math.max(1, Math.floor(content.length / 50));
       const timer = setInterval(() => {
          setDisplayedLength(prev => {
             const next = prev + charsPerTick;
             if (next >= content.length) {
                clearInterval(timer);
                return content.length;
             }
             return next;
          });
       }, 20);
       return () => clearInterval(timer);
    } else if (!isTyping) {
       setDisplayedLength(content.length);
    }
  }, [content, isTyping]);

  useEffect(() => {
    if (isTyping && displayedLength >= content.length) {
       onComplete();
    }
  }, [displayedLength, content.length, isTyping]);

  useEffect(() => {
    const textToParse = content.substring(0, displayedLength);
    Promise.resolve(marked.parse(textToParse)).then(h => {
       setHtml(h);
       onUpdate(); // Trigger scroll continuously while typing
    });
  }, [content, displayedLength]);

  return (
    <div 
      className="prose prose-slate prose-p:leading-relaxed prose-headings:font-semibold prose-a:text-blue-600 max-w-none text-[15px]" 
      dangerouslySetInnerHTML={{ __html: html }} 
    />
  );
}

interface OpenRouterResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}

export default function ChatBot() {
  const [userInput, setUserInput] = useState("");
  const [response, setResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [universalPrompt, setUniversalPrompt] = useState("");
  const [tempPrompt, setTempPrompt] = useState("");
  const [promptSaved, setPromptSaved] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const promptTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const shuffled = [...SUGGESTIONS].sort(() => 0.5 - Math.random());
    setSuggestions(shuffled.slice(0, 4));
  }, []);

  useEffect(() => {
    const savedPrompt = localStorage.getItem("universalPrompt");
    if (savedPrompt) {
      setUniversalPrompt(savedPrompt);
      setTempPrompt(savedPrompt);
    }
  }, []);

  useEffect(() => {
    if (universalPrompt) {
      localStorage.setItem("universalPrompt", universalPrompt);
    } else {
      localStorage.removeItem("universalPrompt");
    }
  }, [universalPrompt]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, response]);

  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [userInput]);

  const constructPromptedMessage = (userMessage: string): string => {
    if (!universalPrompt.trim()) return userMessage;
    return `${universalPrompt.trim()}\n\nUser: ${userMessage}`;
  };

  const sendMessage = async (overrideInput?: string | React.SyntheticEvent) => {
    const inputToSend = typeof overrideInput === 'string' ? overrideInput : userInput;
    if (!inputToSend.trim()) return;

    setUserInput("");
    setChatHistory((prev) => [...prev, { role: "user", content: inputToSend }]);
    setIsLoading(true);
    setResponse("");

    try {
      const promptedMessage = constructPromptedMessage(inputToSend);
      const apiResponse = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: promptedMessage }),
      });

      if (!apiResponse.ok) {
        throw new Error(`HTTP error! status: ${apiResponse.status}`);
      }

      const data: OpenRouterResponse = await apiResponse.json();
      const markdownText = data.choices?.[0]?.message?.content || "No response received.";
      // Instead of parsing entire chunk instantly, mark as typing
      setResponse("completed");
      setChatHistory((prev) => [...prev, { role: "assistant", content: markdownText, isTyping: true }]);
    } catch (error) {
      const errorMessage = `Error: ${error instanceof Error ? error.message : "An unknown error occurred"}`;
      setResponse(errorMessage);
      setChatHistory((prev) => [...prev, { role: "assistant", content: errorMessage }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setChatHistory([]);
    setResponse("");
  };

  const exportChat = () => {
    if (chatHistory.length === 0) return;
    // Basic text export format
    const content = chatHistory.map(msg => `${msg.role === 'user' ? 'You' : 'Assistant'}:\n${msg.content.replace(/<[^>]+>/g, '')}\n\n`).join('');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-export-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const savePrompt = () => {
    setUniversalPrompt(tempPrompt);
    setPromptSaved(true);
    setTimeout(() => setPromptSaved(false), 2000);
  };

  const clearPrompt = () => {
    setUniversalPrompt("");
    setTempPrompt("");
    setPromptSaved(true);
    setTimeout(() => setPromptSaved(false), 2000);
  };

  const openSettings = () => {
    setShowSettings(true);
    setTempPrompt(universalPrompt);
  };

  const closeSettings = () => {
    setShowSettings(false);
    setTempPrompt(universalPrompt);
  };

  return (
    <div className="flex h-screen bg-white font-sans text-gray-900 overflow-hidden relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/20 z-20"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`${isSidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full w-0'} fixed md:relative inset-y-0 left-0 z-30 border-r border-gray-100 flex flex-col bg-[#fdfdfd] transition-all duration-300 overflow-hidden shrink-0 h-full`}>
        <div className="p-4 space-y-4">
          {/* Logo & Made By Section */}
          <div className="flex items-center space-x-2 w-full pb-2 mb-2 border-b border-gray-100">
             <img className="w-6 h-6" width={20} height={20} src="/letter-d.png" alt="logo" />
             <span className="text-sm font-semibold text-gray-700 truncate">Made by Divine with ❤️</span>
          </div>
          <div className="flex items-center space-x-2 w-full">
             <button className="flex items-center space-x-2 px-3 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 flex-1 transition-colors group">
              <Plus className="w-4 h-4 text-gray-500 group-hover:text-gray-700" />
              <span className="text-sm font-medium text-gray-700">New Chat</span>
            </button>
            <div className="p-2 border border-gray-200 rounded-lg bg-gray-50 flex items-center justify-center shrink-0">
               <Command className="w-4 h-4 text-gray-400" />
            </div>
          </div>
          
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search rooms..." 
              className="w-full bg-gray-50 border border-transparent rounded-lg py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 focus:bg-white transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2">
          <div className="px-2 py-2">
            <h3 className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">Today</h3>
            {chatHistory.length > 0 && (
              <div className="space-y-1">
                <button className="w-full text-left px-3 py-2 bg-gray-100 rounded-lg text-sm text-gray-800 font-medium truncate">
                   {chatHistory[0].content}
                </button>
              </div>
            )}
            {chatHistory.length > 2 && (
              <div className="space-y-1 mt-1">
                <button className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-lg text-sm text-gray-600 truncate transition-colors">
                   {chatHistory[2].content}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 flex flex-col space-y-3">
           <button 
             onClick={openSettings}
             className="flex items-center space-x-3 w-full px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors text-sm text-gray-700"
           >
             <Settings className="w-4 h-4 text-gray-500" />
             <span>Settings</span>
           </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen relative bg-white">
        {/* Top bar */}
        <div className="h-14 border-b border-gray-100 flex items-center px-4 justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
           <div className="flex items-center space-x-3">
             <button 
               onClick={() => setIsSidebarOpen(!isSidebarOpen)}
               className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
             >
               <LayoutGrid className="w-5 h-5" />
             </button>
             {universalPrompt && (
                <div className="flex items-center space-x-1.5 px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-medium border border-blue-100">
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></span>
                  <span>Prompt Active</span>
                </div>
             )}
           </div>
           <div className="flex items-center space-x-2">
             {chatHistory.length > 0 && (
               <button 
                  onClick={exportChat}
                  className="text-sm text-gray-500 hover:text-gray-800 flex items-center space-x-1 px-2 py-1 rounded transition-colors hover:bg-gray-100"
                  title="Export Chat"
               >
                 <Download className="w-4 h-4" />
                 <span className="hidden sm:inline">Export</span>
               </button>
             )}
             <button 
                onClick={clearChat}
                className="text-sm text-gray-500 hover:text-red-600 flex items-center space-x-1 px-2 py-1 rounded transition-colors hover:bg-red-50"
             >
               <Trash2 className="w-4 h-4" />
               <span className="hidden sm:inline">Clear</span>
             </button>
           </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto px-4 md:px-0">
          <div className="max-w-3xl mx-auto py-8">
            {chatHistory.length === 0 && !response && (
              <div className="h-[75vh] flex flex-col items-center justify-center space-y-6 w-full">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center border border-blue-100 shadow-sm relative overflow-hidden group">
                  <div className="absolute inset-0 bg-gradient-to-tr from-blue-100/50 to-purple-100/50 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <Bot className="w-8 h-8 text-blue-600 relative z-10" />
                </div>
                <div className="text-center space-y-2">
                  <h1 className="text-2xl font-bold text-gray-800 tracking-tight">How can I help you today?</h1>
                  <p className="text-sm text-gray-500">Pick a suggestion or simply start typing to chat.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl mt-8 px-4">
                  {suggestions.map((suggestion, index) => (
                     <button
                       key={index}
                       onClick={() => sendMessage(suggestion)}
                       className="px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 hover:border-blue-300 transition-all text-left shadow-sm flex items-center group"
                     >
                       <Sparkles className="w-4 h-4 mr-3 text-blue-400 shrink-0 group-hover:text-blue-600 transition-colors" />
                       <span className="truncate">{suggestion}</span>
                     </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-8 pb-32">
              {chatHistory.map((message, index) => (
                <div key={index} className={`flex w-full ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`flex items-start space-x-4 max-w-[85%] ${message.role === "user" ? "flex-row-reverse space-x-reverse" : ""}`}>
                    
                    {message.role === "assistant" && (
                       <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center shrink-0 mt-1 shadow-sm">
                         <Bot className="w-4 h-4 text-white" />
                       </div>
                    )}
                    
                    <div className={`flex flex-col ${message.role === "user" ? "items-end" : "items-start"}`}>
                      {message.role === "user" ? (
                         <div className="px-5 py-3 bg-[#EEF0F5] text-gray-800 rounded-2xl rounded-tr-sm text-[15px] leading-relaxed break-words shadow-sm">
                            {message.content}
                         </div>
                      ) : (
                        <div className="w-full">
                           <div className="flex items-center space-x-2 mb-2">
                             <div className="flex items-center space-x-1 bg-white border border-gray-200 px-2 py-1 rounded-md shadow-sm">
                               <Bot className="w-3 h-3 text-red-500" />
                               <span className="text-xs font-medium text-gray-600">divine-chat-v2</span>
                               <ChevronDown className="w-3 h-3 text-gray-400" />
                             </div>
                           </div>
                           <AssistantMessageRenderer 
                             content={message.content} 
                             isTyping={message.isTyping} 
                             onComplete={() => {
                               setChatHistory(prev => prev.map((msg, idx) => idx === index ? {...msg, isTyping: false} : msg));
                             }} 
                             onUpdate={scrollToBottom}
                           />
                           <div className="flex items-center space-x-2 mt-3">
                              <button 
                                onClick={() => {
                                  const el = document.createElement("div");
                                  el.innerHTML = message.content;
                                  navigator.clipboard.writeText(el.innerText || "");
                                  setCopiedIndex(index);
                                  setTimeout(() => setCopiedIndex(null), 2000);
                                }}
                                className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-white hover:bg-gray-50 rounded-md text-xs font-medium text-gray-500 transition-colors border border-gray-200 shadow-sm"
                              >
                                {copiedIndex === index ? (
                                  <>
                                    <Check className="w-3 h-3 text-green-500" />
                                    <span className="text-green-600">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                           </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {isLoading && (
                 <div className="flex justify-start w-full">
                    <div className="flex items-start space-x-4">
                       <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center shrink-0 shadow-sm mt-1">
                         <Bot className="w-4 h-4 text-white" />
                       </div>
                       <div className="flex flex-col items-start mt-2">
                          <div className="flex space-x-1.5 items-center px-4 py-2 bg-gray-50 rounded-2xl border border-gray-100">
                             <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                             <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                             <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                          </div>
                       </div>
                    </div>
                 </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </div>
        </div>

        {/* Floating Input Area */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-white via-white to-transparent pt-6 pb-6 px-4">
           <div className="max-w-3xl mx-auto">
              <div className="bg-white border border-gray-200 rounded-2xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07)] p-2">
                <textarea
                  ref={textareaRef}
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Start a new message..."
                  className="w-full px-3 py-3 resize-none bg-transparent focus:outline-none text-[15px] placeholder-gray-400 max-h-32 scrollbar-hide"
                  rows={1}
                  disabled={isLoading}
                />
                
                <div className="flex items-center justify-between mt-2 pt-1">
                   <div className="flex items-center space-x-1 text-gray-400">
                      <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                        <Paperclip className="w-4 h-4" />
                      </button>
                      <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                        <Mic className="w-4 h-4" />
                      </button>
                      <div className="w-px h-4 bg-gray-200 mx-1"></div>
                      <button className="flex items-center space-x-1 px-2 py-1.5 hover:bg-gray-100 rounded-lg transition-colors text-xs font-medium text-gray-500">
                        <Command className="w-3 h-3" />
                        <span>Auto</span>
                        <ChevronDown className="w-3 h-3" />
                      </button>
                      <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex items-center text-xs">
                        <MessageSquare className="w-4 h-4 mr-1" />
                        8
                        <ChevronDown className="w-3 h-3 ml-1" />
                      </button>
                      <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex ">
                        <Globe className="w-4 h-4" />
                        <ChevronDown className="w-3 h-3" />
                      </button>
                   </div>
                   
                   <button 
                     onClick={(e) => sendMessage(e)}
                     disabled={isLoading || !userInput.trim()}
                     className={`p-2 rounded-lg transition-colors shadow-sm flex items-center justify-center ${
                       isLoading || !userInput.trim() 
                         ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                         : 'bg-blue-600 hover:bg-blue-700 text-white'
                     }`}
                   >
                     <Send className="w-4 h-4" />
                   </button>
                </div>
              </div>
              <div className="text-center mt-3">
                 <p className="text-[11px] text-gray-400">AI can make mistakes. Verify important information.</p>
              </div>
           </div>
        </div>

        {/* Settings Modal */}
        {showSettings && (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-gray-100 translate-y-0 transform transition-all">
              <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                <div className="flex items-center space-x-2">
                   <Settings className="w-5 h-5 text-gray-600" />
                   <h2 className="text-lg font-semibold text-gray-800">Settings</h2>
                </div>
                <button onClick={closeSettings} className="p-1 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-5 space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 flex items-center space-x-1.5 mb-2">
                    <Edit3 className="w-4 h-4" />
                    <span>Universal Prompt</span>
                  </label>
                  <p className="text-xs text-gray-500 mb-3">Add hidden context to all your messages automatically.</p>
                  <textarea
                    ref={promptTextareaRef}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 resize-none text-sm text-gray-700"
                    placeholder="E.g., Always respond in French... "
                    value={tempPrompt}
                    onChange={(e) => setTempPrompt(e.target.value)}
                    rows={4}
                  />
                </div>
              </div>
              
              <div className="p-5 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                <div>
                  {promptSaved && (
                    <span className="text-sm text-green-600 flex items-center bg-green-50 px-2 py-1 rounded border border-green-100">
                      <Check className="w-4 h-4 mr-1" />
                      Saved
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={clearPrompt}
                    className="px-4 py-2 hover:bg-gray-200 rounded-lg text-sm text-gray-600 font-medium transition-colors"
                  >
                    Clear
                  </button>
                  <button 
                    onClick={savePrompt}
                    className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center"
                  >
                    <Save className="w-4 h-4 mr-1.5" />
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

