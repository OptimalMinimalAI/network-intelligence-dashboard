import { useState } from 'react';
import { DropZone } from '@/components/upload/DropZone';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { ReciprocityLedger } from '@/components/dashboard/ReciprocityLedger';
import { VouchScoreList } from '@/components/dashboard/VouchScoreList';
import { ResurrectionList } from '@/components/dashboard/ResurrectionList';
import { SkillReputationMap } from '@/components/dashboard/SkillReputationMap';
import { Settings } from '@/components/dashboard/Settings';
import { ThemeProvider } from "@/components/theme-provider"
import { ModeToggle } from "@/components/mode-toggle"
import { LayoutDashboard, Upload, Scale, Star, Download, Shield, Sparkles, Clock, Settings as SettingsIcon, Ghost, Award } from 'lucide-react';

function App() {
  const [view, setView] = useState<'upload' | 'dashboard' | 'ledger' | 'vouch' | 'settings' | 'reconnect' | 'skills'>('upload');

  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <div className="min-h-screen bg-background text-foreground font-sans antialiased transition-colors duration-300">
        <header className="border-b sticky top-0 bg-background/80 backdrop-blur-md z-10 transition-all">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
                <span className="text-primary-foreground font-bold text-lg">N</span>
              </div>
              <h1 className="text-xl font-bold tracking-tight hidden md:block">LinkedIn Outpost</h1>
              <h1 className="text-xl font-bold tracking-tight md:hidden">LO</h1>
            </div>

            <div className="flex items-center gap-2">
              <nav className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg border border-border/50 overflow-x-auto max-w-[200px] md:max-w-none no-scrollbar">
                <button
                  onClick={() => setView('dashboard')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap ${view === 'dashboard' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <LayoutDashboard className="w-4 h-4" /> <span className="hidden sm:inline">Dashboard</span>
                </button>
                <button
                  onClick={() => setView('ledger')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap ${view === 'ledger' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <Scale className="w-4 h-4" /> <span className="hidden sm:inline">Ledger</span>
                </button>
                <button
                  onClick={() => setView('vouch')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap ${view === 'vouch' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <Star className="w-4 h-4" /> <span className="hidden sm:inline">Vouch</span>
                </button>
                <button
                  onClick={() => setView('reconnect')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap ${view === 'reconnect' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <Ghost className={`w-4 h-4 ${view === 'reconnect' ? 'text-primary' : ''}`} /> <span className="hidden sm:inline">Reconnect</span>
                </button>
                <button
                  onClick={() => setView('skills')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap ${view === 'skills' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <Award className={`w-4 h-4 ${view === 'skills' ? 'text-primary' : ''}`} /> <span className="hidden sm:inline">Skills</span>
                </button>
                <button
                  onClick={() => setView('upload')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap ${view === 'upload' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <Upload className={`w-4 h-4 ${view === 'upload' ? 'text-primary' : ''}`} /> <span className="hidden sm:inline">Import</span>
                </button>
                <button
                  onClick={() => setView('settings')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap ${view === 'settings' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <SettingsIcon className="w-4 h-4" /> <span className="hidden sm:inline">Settings</span>
                </button>
              </nav>
              <ModeToggle />
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          {view === 'upload' ? (
            <div className="max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Hero Section */}
              <div className="text-center space-y-4 mb-12">
                <h2 className="text-3xl font-bold tracking-tight lg:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">LinkedIn Outpost Dashboard</h2>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                  Transform your LinkedIn data into actionable career intelligence. Understand your relationships like never before.
                </p>
              </div>

              {/* How It Works Section */}
              <div className="mb-12">
                <h3 className="text-xl font-semibold text-center mb-6">How It Works</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  {/* Step 1 */}
                  <div className="relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/50 to-primary/20 rounded-xl blur opacity-30 group-hover:opacity-50 transition duration-300"></div>
                    <div className="relative bg-card border rounded-xl p-6 h-full">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">1</div>
                        <Download className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <h4 className="font-semibold mb-2">Export Your Data</h4>
                      <p className="text-sm text-muted-foreground">
                        Go to LinkedIn Settings → Data Privacy → Get a copy of your data. Select Connections, Messages, Endorsements & Recommendations.
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/50 to-primary/20 rounded-xl blur opacity-30 group-hover:opacity-50 transition duration-300"></div>
                    <div className="relative bg-card border rounded-xl p-6 h-full">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">2</div>
                        <Upload className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <h4 className="font-semibold mb-2">Import CSV Files</h4>
                      <p className="text-sm text-muted-foreground">
                        Drag & drop your exported CSV files below. All processing happens locally in your browser—your data never leaves your device.
                      </p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/50 to-primary/20 rounded-xl blur opacity-30 group-hover:opacity-50 transition duration-300"></div>
                    <div className="relative bg-card border rounded-xl p-6 h-full">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">3</div>
                        <Sparkles className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <h4 className="font-semibold mb-2">Get Insights</h4>
                      <p className="text-sm text-muted-foreground">
                        Explore your Dashboard to see relationship health, track who you owe favors to, and discover your strongest advocates.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Drop Zone */}
              <DropZone />

              {/* Features Section */}
              <div className="mt-16 pt-12 border-t">
                <h3 className="text-xl font-semibold text-center mb-2">What You'll Discover</h3>
                <p className="text-center text-muted-foreground mb-8 max-w-xl mx-auto">Three powerful views to understand your professional network</p>

                <div className="grid md:grid-cols-3 gap-6">
                  {/* Feature 1: Dashboard */}
                  <div className="bg-card border rounded-xl p-6 hover:shadow-lg transition-shadow">
                    <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-4">
                      <Clock className="w-6 h-6 text-blue-500" />
                    </div>
                    <h4 className="font-semibold mb-2">Relationship Health</h4>
                    <p className="text-sm text-muted-foreground">
                      See which connections are "fading" based on a half-life decay model. Relationships weaken over time without interaction—know who needs your attention.
                    </p>
                  </div>

                  {/* Feature 2: Ledger */}
                  <div className="bg-card border rounded-xl p-6 hover:shadow-lg transition-shadow">
                    <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center mb-4">
                      <Scale className="w-6 h-6 text-green-500" />
                    </div>
                    <h4 className="font-semibold mb-2">Reciprocity Ledger</h4>
                    <p className="text-sm text-muted-foreground">
                      Track your social capital. See who has invested in you (endorsements, recommendations) and who you should consider supporting in return.
                    </p>
                  </div>

                  {/* Feature 3: Vouch Score */}
                  <div className="bg-card border rounded-xl p-6 hover:shadow-lg transition-shadow">
                    <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-4">
                      <Star className="w-6 h-6 text-amber-500" />
                    </div>
                    <h4 className="font-semibold mb-2">Vouch Score</h4>
                    <p className="text-sm text-muted-foreground">
                      Identify your top advocates—people most likely to write you a recommendation right now, based on Recency, Depth, and History.
                    </p>
                  </div>
                </div>
              </div>

              {/* Privacy Note */}
              <div className="mt-12 p-6 bg-muted/30 rounded-xl border border-border/50 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Shield className="w-5 h-5 text-green-500" />
                  <span className="font-semibold">100% Private & Local</span>
                </div>
                <p className="text-sm text-muted-foreground max-w-xl mx-auto">
                  Your data is processed entirely in your browser using IndexedDB. Nothing is uploaded to any server. You own your data—always.
                </p>
              </div>
            </div>
          ) : view === 'dashboard' ? (
            <div className="animate-in fade-in zoom-in-95 duration-500">
              <Dashboard />
            </div>
          ) : view === 'ledger' ? (
            <div className="animate-in fade-in zoom-in-95 duration-500">
              <div className="mb-8">
                <h2 className="text-2xl font-bold tracking-tight">Reciprocity Ledger</h2>
                <p className="text-muted-foreground">Track your social capital balance. Recommendations are weighted 5x Endorsements.</p>
              </div>
              <ReciprocityLedger />
            </div>
          ) : view === 'settings' ? (
            <Settings />
          ) : view === 'reconnect' ? (
            <div className="animate-in fade-in zoom-in-95 duration-500">
              <div className="mb-8">
                <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                  <Ghost className="w-6 h-6 text-primary" /> Conversation Resurrection
                </h2>
                <p className="text-muted-foreground">Identify dropped threads and use AI to draft the perfect re-opening line.</p>
              </div>
              <ResurrectionList />
            </div>
          ) : view === 'skills' ? (
            <div className="animate-in fade-in zoom-in-95 duration-500">
              <div className="mb-8">
                <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                  <Award className="w-6 h-6 text-amber-500" /> Skill Reputation Map
                </h2>
                <p className="text-muted-foreground">How your network perceives your professional expertise.</p>
              </div>
              <SkillReputationMap />
            </div>
          ) : (
            <div className="animate-in fade-in zoom-in-95 duration-500">
              <div className="mb-8">
                <h2 className="text-2xl font-bold tracking-tight">Vouch Score</h2>
                <p className="text-muted-foreground">Who is most likely to write you a recommendation today? Based on Recency, Depth, and History.</p>
              </div>
              <VouchScoreList />
            </div>
          )}
        </main>
      </div>
    </ThemeProvider>
  )
}

export default App
