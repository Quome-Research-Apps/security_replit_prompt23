import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { MessageCircle, Users, Zap, Shield, Globe, Bell } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center">
                <MessageCircle className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-semibold">ChatFlow</span>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <a href="/api/login">
                <Button data-testid="button-login">Sign In</Button>
              </a>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight">
                  Connect & Chat{" "}
                  <span className="text-primary">Instantly</span>
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg">
                  Experience seamless real-time messaging with private conversations 
                  and powerful group chats. Stay connected with who matters most.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <a href="/api/login">
                  <Button size="lg" className="w-full sm:w-auto" data-testid="button-get-started">
                    Get Started Free
                  </Button>
                </a>
              </div>
              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span>End-to-end secure</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" />
                  <span>Real-time sync</span>
                </div>
              </div>
            </div>
            <div className="relative lg:pl-8">
              <div className="relative rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-1">
                <div className="rounded-xl bg-card border shadow-2xl overflow-hidden">
                  <div className="p-4 border-b bg-muted/50">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-destructive/70" />
                      <div className="h-3 w-3 rounded-full bg-yellow-500/70" />
                      <div className="h-3 w-3 rounded-full bg-green-500/70" />
                    </div>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="flex gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/20 flex-shrink-0" />
                      <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-2.5 max-w-[80%]">
                        <p className="text-sm">Hey! How's the project going?</p>
                      </div>
                    </div>
                    <div className="flex gap-3 justify-end">
                      <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[80%]">
                        <p className="text-sm">Going great! Just finished the new features</p>
                      </div>
                      <div className="h-10 w-10 rounded-full bg-primary/30 flex-shrink-0" />
                    </div>
                    <div className="flex gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/20 flex-shrink-0" />
                      <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-2.5 max-w-[80%]">
                        <p className="text-sm">Awesome! Can't wait to see it</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-serif font-bold mb-4">Everything you need to stay connected</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Powerful features designed for seamless communication
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={<MessageCircle className="h-6 w-6" />}
              title="Direct Messages"
              description="Private one-on-one conversations with instant delivery and read receipts"
            />
            <FeatureCard
              icon={<Users className="h-6 w-6" />}
              title="Group Chats"
              description="Create groups with admin controls to manage members and conversations"
            />
            <FeatureCard
              icon={<Zap className="h-6 w-6" />}
              title="Real-time Updates"
              description="Messages appear instantly without refreshing - stay in the flow"
            />
            <FeatureCard
              icon={<Globe className="h-6 w-6" />}
              title="Online Status"
              description="See when your contacts are online and ready to chat"
            />
            <FeatureCard
              icon={<Bell className="h-6 w-6" />}
              title="Notifications"
              description="Never miss an important message with smart notifications"
            />
            <FeatureCard
              icon={<Shield className="h-6 w-6" />}
              title="Secure & Private"
              description="Your conversations are protected with enterprise-grade security"
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <MessageCircle className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold">ChatFlow</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Built with Replit
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="group p-6 rounded-xl bg-card border hover-elevate transition-all duration-200">
      <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4 group-hover:scale-105 transition-transform">
        {icon}
      </div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
