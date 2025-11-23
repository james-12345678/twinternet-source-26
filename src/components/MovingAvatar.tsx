import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { X } from "lucide-react";

const MovingAvatar = () => {
  const { user } = useAuth();
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [twinData, setTwinData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [conversationInput, setConversationInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const animationFrameRef = useRef<number | null>(null);
  const angleRef = useRef<number>(0);

  // Circular/revolving movement animation
  useEffect(() => {
    const animate = () => {
      const radius = 150; // Distance from center
      const avatarSize = 64; // Avatar width/height

      // Get viewport center
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;

      // Calculate position on circle
      const x = centerX + radius * Math.cos(angleRef.current) - avatarSize / 2;
      const y = centerY + radius * Math.sin(angleRef.current) - avatarSize / 2;

      setPosition({
        x: Math.max(0, Math.min(x, window.innerWidth - avatarSize)),
        y: Math.max(0, Math.min(y, window.innerHeight - avatarSize)),
      });

      // Increment angle for continuous rotation (360 degrees = 2π radians)
      angleRef.current += Math.PI / 720; // 0.5 degrees per frame (~6 seconds per full rotation at 60fps)

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const fetchWhoYouAre = async () => {
    if (!user || !user.id) {
      setError("User ID not available");
      return;
    }

    setIsLoading(true);
    setError(null);

    const endpoint = `api/user-inferences/api/user-inferences/summaries`;

    try {
      const response = await apiFetch(endpoint);
      const text = await response.text();
      const data = text ? JSON.parse(text) : null;

      if (!response.ok) {
        setError(data?.message || text || `HTTP ${response.status}`);
        return;
      }

      setTwinData(data);
    } catch (err) {
      console.error("Error fetching who you are:", err);
      setError("Failed to fetch personality data. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAvatarClick = async () => {
    setShowModal(true);
    await fetchWhoYouAre();
  };

  const handleConversationSubmit = async () => {
    if (!conversationInput.trim()) return;

    setIsSubmitting(true);
    try {
      // TODO: Connect to the appropriate API endpoint for conversation/chat
      // For now, just clear the input and show success
      console.log("User message:", conversationInput);
      setConversationInput("");
    } catch (err) {
      console.error("Error submitting conversation:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Moving Avatar Button */}
      <div className="fixed z-50" style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}>
        <button
          onClick={handleAvatarClick}
          className="w-16 h-16 rounded-full bg-gradient-to-br from-electric-teal to-neural-blue flex flex-col items-center justify-center text-white shadow-lg hover:shadow-2xl ring-2 ring-ai-accent/30 hover:ring-ai-accent/50 transition-all duration-200 cursor-pointer hover:scale-110 relative"
          title={`${user?.name || 'User'} - Living CV - Click to capture your personality`}
        >
          <img
            src="https://cdn.builder.io/api/v1/image/assets%2F9eb589ffbc6c49358297f18e37def568%2F0fb538707ff246ea959191443a319ae0?format=webp&width=800"
            alt="Living CV Avatar"
            className="w-14 h-14 rounded-full object-cover"
          />
        </button>
        {user?.name && (
          <div className="absolute top-full mt-2 left-1/2 transform -translate-x-1/2 whitespace-nowrap bg-foreground text-background text-xs font-semibold px-2 py-1 rounded-md shadow-md">
            {user.name} Living CV
          </div>
        )}
      </div>

      {/* Modal for showing data */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-4">
          <DialogHeader className="sr-only">
            <DialogTitle>Your Living CV</DialogTitle>
          </DialogHeader>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-3 border-electric-teal border-t-transparent rounded-full animate-spin" />
            </div>
          ) : error ? (
            <Card className="p-4 bg-red-50 border-red-200">
              <p className="text-xs text-red-600">{error}</p>
              <Button
                onClick={fetchWhoYouAre}
                className="mt-2 w-full text-xs"
                size="sm"
              >
                Try Again
              </Button>
            </Card>
          ) : twinData ? (
            <div className="space-y-4">
              {/* Header Section */}
              <div className="border-b pb-4">
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-electric-teal to-neural-blue flex-shrink-0 overflow-hidden ring-2 ring-electric-teal">
                    <img
                      src="https://cdn.builder.io/api/v1/image/assets%2F9eb589ffbc6c49358297f18e37def568%2F0fb538707ff246ea959191443a319ae0?format=webp&width=800"
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-base font-bold text-black">
                      {user?.name || "User"}
                    </h2>
                    {twinData.title && (
                      <p className="text-xs text-black/70 mt-1">
                        {twinData.title}
                      </p>
                    )}
                    {twinData.summary && (
                      <p className="text-xs text-black/70 mt-2 leading-loose">
                        {twinData.summary}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Personality, Skills, and Experience Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Personality Card */}
                <Card className="p-4 border border-electric-teal/20 bg-gradient-to-br from-electric-teal/5 to-transparent">
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-bold text-sm text-black mb-2 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-electric-teal" />
                        Personality
                      </h3>
                    </div>

                    {/* Personality/Title */}
                    {twinData.personality && (
                      <div>
                        <p className="text-xs text-black leading-loose font-normal break-words">
                          {twinData.personality}
                        </p>
                      </div>
                    )}

                    {/* Key Traits */}
                    {twinData.traits && (
                      <div>
                        <ul className="space-y-1">
                          {Array.isArray(twinData.traits)
                            ? twinData.traits.slice(0, 5).map((trait: string, idx: number) => (
                                <li key={idx} className="text-xs text-black flex items-start gap-2">
                                  <span className="text-electric-teal mt-0.5">•</span>
                                  <span>{trait}</span>
                                </li>
                              ))
                            : null}
                        </ul>
                      </div>
                    )}
                  </div>
                </Card>
                {/* Skills Card */}
                <Card className="p-4 border border-neural-blue/20 bg-gradient-to-br from-neural-blue/5 to-transparent">
                  <div className="space-y-3">
                    <h3 className="font-bold text-sm text-black mb-2 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-neural-blue" />
                      Skills
                    </h3>

                    {(twinData.skills || twinData.competencies) ? (
                      <ul className="space-y-1">
                        {Array.isArray(twinData.skills) ? (
                          twinData.skills.slice(0, 6).map((skill: any, idx: number) => (
                            <li key={idx} className="text-xs text-black flex items-start gap-2">
                              <span className="text-neural-blue mt-0.5">•</span>
                              <span>
                                {typeof skill === "string" ? skill : skill.name}
                                {skill.proficiency && (
                                  <span className="text-black/60 ml-1">
                                    ({skill.proficiency})
                                  </span>
                                )}
                              </span>
                            </li>
                          ))
                        ) : typeof twinData.skills === "string" ? (
                          <li className="text-xs text-black flex items-start gap-2">
                            <span className="text-neural-blue mt-0.5">•</span>
                            <span>{twinData.skills}</span>
                          </li>
                        ) : null}
                      </ul>
                    ) : (
                      <p className="text-xs text-black/60">No skills added yet</p>
                    )}
                  </div>
                </Card>

                {/* Experience Card */}
                <Card className="p-4 border border-cyan-500/20 bg-gradient-to-br from-cyan-500/5 to-transparent">
                  <div className="space-y-3">
                    <h3 className="font-bold text-sm text-black mb-2 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-cyan-500" />
                      Experience
                    </h3>

                    {(twinData.experience || twinData.experiences) ? (
                      <ul className="space-y-1">
                        {Array.isArray(twinData.experience || twinData.experiences) ? (
                          (twinData.experience || twinData.experiences).slice(0, 3).map(
                            (exp: any, idx: number) => (
                              <li key={idx} className="text-xs text-black flex items-start gap-2">
                                <span className="text-cyan-500 mt-0.5">•</span>
                                <span>
                                  {exp.title || exp.role}
                                  {(exp.company || exp.organization) && (
                                    <span className="text-black/60">
                                      {" "}at {exp.company || exp.organization}
                                    </span>
                                  )}
                                  {(exp.period || exp.duration) && (
                                    <span className="text-black/50">
                                      {" "}({exp.period || exp.duration})
                                    </span>
                                  )}
                                </span>
                              </li>
                            )
                          )
                        ) : typeof twinData.experience === "string" ? (
                          <li className="text-xs text-black flex items-start gap-2">
                            <span className="text-cyan-500 mt-0.5">•</span>
                            <span>{twinData.experience}</span>
                          </li>
                        ) : null}
                      </ul>
                    ) : (
                      <p className="text-xs text-black/60">No experience added yet</p>
                    )}
                  </div>
                </Card>
              </div>

              {/* Empty State */}
              {!twinData.summary &&
                !twinData.skills &&
                !twinData.experience &&
                !twinData.traits && (
                  <Card className="p-4 border border-black/10">
                    <p className="text-xs text-black/60 text-center">
                      Your CV data is being built. Answer more questions in the Capture Your
                      Personality section to populate your Living CV.
                    </p>
                  </Card>
                )}

              {/* Conversation Section */}
              <div className="border-t pt-4 mt-4">
                <h3 className="text-sm font-bold text-black mb-3 text-center">
                  I am {user?.name || "User"} Living CV. Talk to me
                </h3>
                <div className="space-y-2">
                  <Textarea
                    placeholder=""
                    value={conversationInput}
                    onChange={(e) => setConversationInput(e.target.value)}
                    className="resize-none text-xs"
                    rows={3}
                  />
                  <Button
                    onClick={handleConversationSubmit}
                    disabled={!conversationInput.trim() || isSubmitting}
                    className="w-full text-xs"
                  >
                    {isSubmitting ? "Submitting..." : "Submit"}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MovingAvatar;
