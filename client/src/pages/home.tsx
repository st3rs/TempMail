import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Copy, RefreshCw, Mail, Clock, Inbox } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Domain, TempEmail, Message } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [selectedDomain, setSelectedDomain] = useState<string>("");
  const [currentEmail, setCurrentEmail] = useState<TempEmail | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  // Fetch active domains
  const { data: domains = [], isLoading: domainsLoading } = useQuery<Domain[]>({
    queryKey: ["/api/domains/active"],
  });

  // Set default domain
  useEffect(() => {
    if (domains.length > 0 && !selectedDomain) {
      setSelectedDomain(domains[0].id);
    }
  }, [domains, selectedDomain]);

  // Fetch messages for current email
  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery<Message[]>({
    queryKey: ["/api/messages", currentEmail?.id],
    enabled: !!currentEmail,
  });

  // Generate email mutation
  const generateMutation = useMutation<TempEmail, Error, void>({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/emails/generate", { domainId: selectedDomain });
      return await res.json();
    },
    onSuccess: (data: TempEmail) => {
      setCurrentEmail(data);
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      toast({
        title: "Email Generated",
        description: "Your temporary email is ready to use!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate email. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Auto-refresh messages every 10 seconds
  useEffect(() => {
    if (!currentEmail) return;
    
    const interval = setInterval(() => {
      refetchMessages();
    }, 10000);

    return () => clearInterval(interval);
  }, [currentEmail, refetchMessages]);

  // Update countdown timer
  useEffect(() => {
    if (!currentEmail) return;

    const updateTimer = () => {
      const now = new Date().getTime();
      const expiry = new Date(currentEmail.expiresAt).getTime();
      const diff = expiry - now;

      if (diff <= 0) {
        setTimeRemaining("Expired");
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [currentEmail]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: "Email address copied to clipboard",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">T</span>
            </div>
            <span className="text-xl font-semibold">TempMail</span>
          </div>
          <div className="flex items-center gap-2">
            {user?.isAdmin && (
              <Button variant="outline" asChild data-testid="button-admin-panel">
                <a href="/admin">Admin Panel</a>
              </Button>
            )}
            <ThemeToggle />
            <Button variant="outline" asChild data-testid="button-logout">
              <a href="/api/logout">Logout</a>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        {/* Email Generator Card */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-2xl">Generate Temporary Email</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {!currentEmail ? (
              <>
                <div>
                  <label className="text-sm font-medium mb-2 block">Select Domain</label>
                  {domainsLoading ? (
                    <Skeleton className="h-10 w-full" />
                  ) : (
                    <Select value={selectedDomain} onValueChange={setSelectedDomain}>
                      <SelectTrigger data-testid="select-domain">
                        <SelectValue placeholder="Choose a domain" />
                      </SelectTrigger>
                      <SelectContent>
                        {domains.map((domain) => (
                          <SelectItem key={domain.id} value={domain.id}>
                            @{domain.domain}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => generateMutation.mutate()}
                  disabled={generateMutation.isPending || !selectedDomain}
                  data-testid="button-generate-email"
                >
                  {generateMutation.isPending ? (
                    <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                  ) : (
                    <Mail className="h-5 w-5 mr-2" />
                  )}
                  Generate Email
                </Button>
              </>
            ) : (
              <>
                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">Your Temporary Email</label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-lg font-mono bg-muted p-3 rounded-md" data-testid="text-current-email">
                      {currentEmail.email}
                    </code>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => copyToClipboard(currentEmail.email)}
                      data-testid="button-copy-email"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Expires in:</span>
                    <Badge variant="secondary" data-testid="text-time-remaining">{timeRemaining}</Badge>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => generateMutation.mutate()}
                    disabled={generateMutation.isPending}
                    data-testid="button-generate-new"
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${generateMutation.isPending ? 'animate-spin' : ''}`} />
                    Generate New
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Inbox */}
        {currentEmail && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap space-y-0 pb-4">
              <CardTitle className="flex items-center gap-2">
                <Inbox className="h-5 w-5" />
                Inbox ({messages.length})
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refetchMessages()}
                data-testid="button-refresh-inbox"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {messagesLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12">
                  <Mail className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">No messages yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Messages will appear here when received
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((message) => (
                    <Card
                      key={message.id}
                      className="hover-elevate cursor-pointer"
                      onClick={() => setSelectedMessage(message)}
                      data-testid={`card-message-${message.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate" data-testid={`text-sender-${message.id}`}>
                              {message.sender}
                            </p>
                            <p className="text-sm text-muted-foreground truncate" data-testid={`text-subject-${message.id}`}>
                              {message.subject}
                            </p>
                          </div>
                          <Badge variant="outline" className="shrink-0">
                            {new Date(message.receivedAt).toLocaleTimeString()}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>

      {/* Message Detail Modal */}
      <Dialog open={!!selectedMessage} onOpenChange={() => setSelectedMessage(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle data-testid="text-modal-subject">{selectedMessage?.subject}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-1">From</p>
              <p className="font-medium" data-testid="text-modal-sender">{selectedMessage?.sender}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Received</p>
              <p data-testid="text-modal-received">
                {selectedMessage && new Date(selectedMessage.receivedAt).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Message</p>
              <div className="bg-muted p-4 rounded-md whitespace-pre-wrap" data-testid="text-modal-body">
                {selectedMessage?.body}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
