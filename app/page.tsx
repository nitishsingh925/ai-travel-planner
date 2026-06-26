"use client";

import React, { useState, useEffect } from "react";
import {
  Plane,
  Hotel,
  Calendar,
  MapPin,
  Sparkles,
  Clock,
  Compass,
  IndianRupee,
  AlertCircle,
  CheckCircle,
  Loader2,
  ChevronRight,
  Info,
  Backpack,
  Map,
  Terminal,
  ArrowRight,
  ShieldAlert
} from "lucide-react";

interface AgentLog {
  agent: string;
  message: string;
  data?: any;
}

const INDIAN_AIRPORTS = [
  { code: "DEL", name: "New Delhi (DEL) - Indira Gandhi International" },
  { code: "BOM", name: "Mumbai (BOM) - Chhatrapati Shivaji Maharaj" },
  { code: "BLR", name: "Bengaluru (BLR) - Kempegowda International" },
  { code: "MAA", name: "Chennai (MAA) - Chennai International" },
  { code: "CCU", name: "Kolkata (CCU) - Netaji Subhas Chandra Bose" },
  { code: "HYD", name: "Hyderabad (HYD) - Rajiv Gandhi International" }
];

const INT_AIRPORTS = [
  { code: "HND", name: "Tokyo (HND) - Haneda Airport, Japan" },
  { code: "JFK", name: "New York (JFK) - John F. Kennedy, USA" },
  { code: "LHR", name: "London (LHR) - Heathrow Airport, UK" },
  { code: "SIN", name: "Singapore (SIN) - Changi Airport, Singapore" },
  { code: "CDG", name: "Paris (CDG) - Charles de Gaulle, France" },
  { code: "DXB", name: "Dubai (DXB) - Dubai International, UAE" },
  { code: "DPS", name: "Bali (DPS) - Ngurah Rai Airport, Indonesia" }
];

export default function Home() {
  // Form State
  const [origin, setOrigin] = useState("DEL");
  const [destination, setDestination] = useState("HND");
  const [startDate, setStartDate] = useState("");
  const [endDate, setStartDateEnd] = useState("");
  const [budget, setBudget] = useState("Business");
  const [notes, setNotes] = useState("Interested in modern technology, historical temples, local dining, and quiet hotels. Prefer direct flights.");

  // Execution State
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [result, setResult] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<string>("itinerary");
  const [showAllDays, setShowAllDays] = useState(false);

  // Helper to compile calendar date string for itinerary days
  const getDayDateString = (start: string, dayIndex: number) => {
    if (!start) return "";
    const date = new Date(start);
    date.setDate(date.getDate() + dayIndex);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  // Helper to calculate days count
  const getDaysCount = (start: string, end: string) => {
    if (!start || !end) return 0;
    const sDate = new Date(start);
    const eDate = new Date(end);
    const diffTime = eDate.getTime() - sDate.getTime();
    if (diffTime < 0) return 0;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const nightsCount = getDaysCount(startDate, endDate);
  const daysCount = nightsCount > 0 ? nightsCount + 1 : 0;

  // Default dates helper: Set start date to tomorrow (today + 1 day) and end date to tomorrow + 7 days (1 week)
  useEffect(() => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    const oneWeekLater = new Date(tomorrow);
    oneWeekLater.setDate(tomorrow.getDate() + 7);

    setStartDate(tomorrow.toISOString().split("T")[0]);
    setStartDateEnd(oneWeekLater.toISOString().split("T")[0]);
  }, []);

  // Steps list for agent visualization
  const steps = [
    { name: "Flight Agent", desc: "Analyzing flight options & schedules", icon: Plane },
    { name: "Hotel Agent", desc: "Researching local lodging & amenities", icon: Hotel },
    { name: "Itinerary Agent", desc: "Synthesizing days and activities", icon: Map },
    { name: "Final Agent", desc: "Calculating cost & polishing recommendations", icon: Sparkles },
  ];

  // Simulated stepper updates while backend API is running
  useEffect(() => {
    let interval: any;
    if (isLoading) {
      setActiveStep(0);
      interval = setInterval(() => {
        setActiveStep((prev) => {
          if (prev < 3) {
            return prev + 1;
          } else {
            clearInterval(interval);
            return prev;
          }
        });
      }, 3500); // Progress through agents every 3.5s
    } else {
      setActiveStep(0);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setResult(null);
    setActiveTab("itinerary");
    setShowAllDays(false);

    try {
      const response = await fetch("/api/plan-trip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin,
          destination,
          startDate,
          endDate,
          budget,
          notes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate travel plan.");
      }

      setResult(data);
      setActiveStep(4); // Fully completed
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50 font-sans antialiased">
      {/* Premium Header */}
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md sticky top-0 z-50 transition-colors">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-sky-500 to-indigo-600 rounded-xl text-white shadow-md shadow-sky-500/20">
              <Compass className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="font-bold text-xl tracking-tight bg-gradient-to-r from-sky-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent dark:from-sky-400 dark:to-purple-400">
                AI Travel Planner
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Multi-Agent Planner</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-900/30">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
              LangGraph Enabled
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Trip request form (Left Side) */}
        <section className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="w-5 h-5 text-sky-500" />
              <h2 className="font-bold text-lg">Define Your Adventure</h2>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Origin (Indian Int'l Airport)</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 z-10" />
                  <input
                    list="origin-suggestions"
                    type="text"
                    required
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="e.g. DEL, BOM"
                    className="w-full pl-10 pr-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-semibold text-sm"
                  />
                  <datalist id="origin-suggestions">
                    {INDIAN_AIRPORTS.map((ap) => (
                      <option key={ap.code} value={ap.code}>
                        {ap.name}
                      </option>
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Destination (Outside India)</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-500 z-10" />
                  <input
                    list="destination-suggestions"
                    type="text"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. HND, JFK"
                    className="w-full pl-10 pr-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-semibold text-sm"
                  />
                  <datalist id="destination-suggestions">
                    {INT_AIRPORTS.map((ap) => (
                      <option key={ap.code} value={ap.code}>
                        {ap.name}
                      </option>
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Start Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full pl-10 pr-3 py-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-medium text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">End Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setStartDateEnd(e.target.value)}
                      className="w-full pl-10 pr-3 py-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-medium text-xs"
                    />
                  </div>
                </div>
              </div>

              {startDate && endDate && (
                <div className="bg-sky-50 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/50 rounded-2xl p-3 text-center text-xs font-bold text-sky-700 dark:text-sky-400">
                  📅 Trip Duration: {nightsCount} Nights / {daysCount} Days
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Budget Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {["Economy", "Business", "Luxury"].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setBudget(level)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        budget === level
                          ? "bg-sky-50 border-sky-200 text-sky-700 dark:bg-sky-950/40 dark:border-sky-900/50 dark:text-sky-400 shadow-sm"
                          : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800/50"
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Special Requests</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferences, interests, food requirements, transit style..."
                  rows={4}
                  className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-medium text-sm resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 disabled:from-zinc-400 disabled:to-zinc-500 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-sky-500/10 hover:shadow-sky-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Assembling Agents...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Plan My Trip
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 flex gap-3.5 items-start">
            <Info className="w-5 h-5 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
              <span className="font-bold text-zinc-900 dark:text-zinc-200">How it works: </span> 
              Your request is routed through a LangGraph. Each node operates as a dedicated agent querying flights, lodging, timelines, and budgets, refining outcomes sequentially.
            </div>
          </div>
        </section>

        {/* Workflow Runner & Output display (Right Side) */}
        <section className="lg:col-span-8 flex flex-col gap-6">
          {/* Default State */}
          {!isLoading && !result && !error && (
            <div className="flex-1 min-h-[500px] border border-zinc-200 dark:border-zinc-800 rounded-3xl bg-white dark:bg-zinc-900 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-sky-50 to-indigo-50 dark:from-sky-950/20 dark:to-indigo-950/20 border border-sky-100/50 dark:border-sky-900/30 flex items-center justify-center text-sky-500 mb-6">
                <Compass className="w-10 h-10 animate-bounce" />
              </div>
              <h3 className="font-bold text-xl mb-2">No Active Travel Plan</h3>
              <p className="text-zinc-500 dark:text-zinc-400 text-sm max-w-sm leading-relaxed mb-6 font-medium">
                Enter your departure details, destination, and interests. Let our multi-agent network build your itinerary.
              </p>
              <div className="inline-flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950/30 px-3.5 py-1.5 rounded-full border border-indigo-200/50 dark:border-indigo-900/30">
                <Sparkles className="w-3.5 h-3.5" /> Ready for your next journey
              </div>
            </div>
          )}

          {/* Loading / Active Stepper Animation */}
          {isLoading && (
            <div className="border border-zinc-200 dark:border-zinc-800 rounded-3xl bg-white dark:bg-zinc-900 p-6 flex flex-col gap-6 shadow-sm min-h-[500px]">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <Loader2 className="w-5 h-5 text-sky-500 animate-spin" />
                  LangGraph Agents Processing...
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-medium">
                  Collaborative routing: agents are querying resources and synthesizing data.
                </p>
              </div>

              {/* Graphical Steps */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {steps.map((step, idx) => {
                  const Icon = step.icon;
                  const isCurrent = activeStep === idx;
                  const isPast = activeStep > idx;

                  return (
                    <div
                      key={step.name}
                      className={`p-4 rounded-2xl border transition-all ${
                        isCurrent
                          ? "bg-sky-50/50 border-sky-300 dark:bg-sky-950/20 dark:border-sky-800 ring-1 ring-sky-500/20 shadow-sm"
                          : isPast
                          ? "bg-emerald-50/20 border-emerald-200 dark:bg-emerald-950/10 dark:border-emerald-900/50 opacity-80"
                          : "bg-zinc-50/50 border-zinc-200 dark:bg-zinc-900/50 dark:border-zinc-800 opacity-50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div
                          className={`p-2 rounded-xl text-white ${
                            isCurrent
                              ? "bg-sky-500 shadow-md shadow-sky-500/20"
                              : isPast
                              ? "bg-emerald-500"
                              : "bg-zinc-400 dark:bg-zinc-700"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        {isPast && <CheckCircle className="w-4.5 h-4.5 text-emerald-500" />}
                        {isCurrent && <span className="w-2 h-2 bg-sky-500 rounded-full animate-ping" />}
                      </div>
                      <h4 className="font-bold text-sm">{step.name}</h4>
                      <p className="text-2xs text-zinc-500 dark:text-zinc-400 mt-1 font-medium leading-normal">{step.desc}</p>
                    </div>
                  );
                })}
              </div>

              {/* Running Terminal/Agent Output */}
              <div className="flex-1 bg-zinc-950 rounded-2xl p-5 font-mono text-xs text-zinc-300 border border-zinc-800 flex flex-col gap-3 min-h-[220px]">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-2 text-zinc-500 font-bold uppercase tracking-wider text-2xs">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-3.5 h-3.5 text-sky-400" />
                    <span>Agent Stream Console</span>
                  </div>
                  <span className="text-2xs">Executing Graph</span>
                </div>
                <div className="flex flex-col gap-2.5 overflow-y-auto max-h-[200px] flex-1 pr-2">
                  <div className="text-sky-400 font-medium">{`> Initializing Graph: start -> flightAgent`}</div>
                  {activeStep >= 0 && (
                    <div className="animate-fade-in">
                      <span className="text-zinc-500 font-bold">[Flight Agent]</span> Researching airline options & average tariffs from {origin} to {destination} for {startDate}...
                    </div>
                  )}
                  {activeStep >= 1 && (
                    <div className="animate-fade-in">
                      <span className="text-emerald-500 font-bold">✓ Flights Loaded.</span> Transitioning: flightAgent ➔ hotelAgent
                      <br />
                      <span className="text-zinc-500 font-bold">[Hotel Agent]</span> Querying lodging databases for target budget level ({budget}). Searching near major attractions in {destination}...
                    </div>
                  )}
                  {activeStep >= 2 && (
                    <div className="animate-fade-in">
                      <span className="text-emerald-500 font-bold">✓ Hotels Loaded.</span> Transitioning: hotelAgent ➔ itineraryAgent
                      <br />
                      <span className="text-zinc-500 font-bold">[Itinerary Agent]</span> Compiling flight arrivals, hotel check-ins, local meals, and daily activities to fit schedule...
                    </div>
                  )}
                  {activeStep >= 3 && (
                    <div className="animate-fade-in">
                      <span className="text-emerald-500 font-bold">✓ Itinerary Compiled.</span> Transitioning: itineraryAgent ➔ finalAgent
                      <br />
                      <span className="text-zinc-500 font-bold">[Final Agent]</span> Reviewing budget boundaries, packing checklist, weather conditions, local transit, and computing estimates...
                    </div>
                  )}
                  <div className="text-zinc-500 text-2xs animate-pulse mt-auto">{`❯ Node processing in progress...`}</div>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="border border-red-200 dark:border-red-900/50 rounded-3xl bg-red-50/30 dark:bg-red-950/15 p-6 flex flex-col gap-4">
              <div className="flex gap-3 items-start">
                <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0" />
                <div>
                  <h3 className="font-bold text-red-800 dark:text-red-300">Generation Failed</h3>
                  <p className="text-sm text-red-700/80 dark:text-red-400/80 mt-1 leading-relaxed font-medium">
                    {error}
                  </p>
                </div>
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 border-t border-red-100 dark:border-red-950/30 pt-3">
                <span className="font-bold">Troubleshooting Note: </span> 
                Ensure your <code className="bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded font-mono text-2xs text-zinc-800 dark:text-zinc-200">GOOGLE_API_KEY</code> is correctly set in your environment or <code className="bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded font-mono text-2xs">.env.local</code> file and restart the dev server.
              </div>
            </div>
          )}

          {/* Results Display */}
          {result && (
            <div className="border border-zinc-200 dark:border-zinc-800 rounded-3xl bg-white dark:bg-zinc-900 shadow-sm overflow-hidden flex flex-col">
              {/* Trip Metadata Header */}
              <div className="bg-gradient-to-r from-sky-550/10 via-indigo-550/10 to-purple-550/10 dark:from-sky-950/20 dark:to-purple-950/20 p-6 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Travel Plan Ready</span>
                  <h3 className="font-extrabold text-2xl tracking-tight mt-1 flex items-center gap-2">
                    {result.input.destination}
                    <ArrowRight className="w-5 h-5 text-zinc-400" />
                    <span className="text-zinc-500 font-normal text-lg">{result.input.budget} Trip</span>
                  </h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400 mt-2 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-sky-500" /> From {result.input.origin}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> {result.input.startDate} to {result.input.endDate}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 font-bold px-2 py-0.5 rounded text-[10px] border border-sky-200/20 dark:border-sky-900/30">
                      {getDaysCount(result.input.startDate, result.input.endDate)} Nights / {getDaysCount(result.input.startDate, result.input.endDate) + 1} Days
                    </span>
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs text-left min-w-[160px]">
                  <div className="text-2xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Est. Budget</div>
                  <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {result.finalPlan?.costEstimation?.total || "₹45,000"}
                  </div>
                  <div className="text-[10px] text-zinc-400 dark:text-zinc-500 font-semibold mt-1">Flights, Lodging, Activities</div>
                </div>
              </div>

              {/* Tabs Navigation */}
              <div className="flex border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto scrollbar-none bg-zinc-50/50 dark:bg-zinc-900/50">
                {[
                  { id: "itinerary", label: "Itinerary", icon: Map },
                  { id: "flights", label: "Flights", icon: Plane },
                  { id: "hotels", label: "Hotels", icon: Hotel },
                  { id: "tips", label: "Advice & Tips", icon: Backpack },
                  { id: "logs", label: "Agent Execution Logs", icon: Terminal },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-5 py-4 border-b-2 font-bold text-xs flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? "border-sky-500 text-sky-600 dark:text-sky-400 bg-white dark:bg-zinc-900"
                          : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab Contents */}
              <div className="p-6 flex-1 min-h-[350px]">
                {/* 1. ITINERARY TAB */}
                {activeTab === "itinerary" && (
                  <div className="flex flex-col gap-6">
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 italic leading-relaxed bg-zinc-50 dark:bg-zinc-900/50 p-4 border-l-4 border-sky-500 rounded-r-xl font-medium">
                      "{result.finalPlan?.summary}"
                    </p>

                    <div className="relative pl-6 border-l border-zinc-200 dark:border-zinc-800 flex flex-col gap-8 mt-4">
                      {result.itinerary?.slice(0, showAllDays ? undefined : 7).map((day: any) => (
                        <div key={day.day} className="relative group">
                          {/* Timeline dot */}
                          <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 border-sky-500 bg-white dark:bg-zinc-950 group-hover:scale-125 transition-transform" />

                          <div className="bg-zinc-50 dark:bg-zinc-800/30 hover:bg-zinc-100/50 dark:hover:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-2xl p-5 transition-colors">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                              <h4 className="font-extrabold text-base tracking-tight flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-lg bg-sky-500 text-white text-xs font-black">
                                  {getDayDateString(result.input.startDate, day.day - 1)}
                                </span>
                                <span className="text-2xs text-zinc-400 dark:text-zinc-500 font-bold uppercase tracking-wider">
                                  Day {day.day}
                                </span>
                                <span className="text-zinc-400 dark:text-zinc-600 font-light">|</span>
                                {day.title}
                              </h4>
                              <span className="text-xs text-zinc-500 dark:text-zinc-400 font-bold bg-zinc-200/50 dark:bg-zinc-800 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                <IndianRupee className="w-3 h-3 text-emerald-500" /> Activities: {day.activitiesCost}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs mt-4">
                              <div className="p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800/50 flex flex-col gap-1">
                                <span className="font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider text-[10px]">Morning</span>
                                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">{day.morning}</p>
                              </div>
                              <div className="p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800/50 flex flex-col gap-1">
                                <span className="font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider text-[10px]">Afternoon</span>
                                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">{day.afternoon}</p>
                              </div>
                              <div className="p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800/50 flex flex-col gap-1">
                                <span className="font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider text-[10px]">Evening</span>
                                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">{day.evening}</p>
                              </div>
                            </div>

                            <div className="border-t border-zinc-200/50 dark:border-zinc-800/60 mt-4 pt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                              <div className="flex flex-wrap gap-2.5 font-semibold">
                                <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800">🍳 B: {day.meals?.breakfast}</span>
                                <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800">🍱 L: {day.meals?.lunch}</span>
                                <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800">🍣 D: {day.meals?.dinner}</span>
                              </div>
                              <div className="font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                                <Hotel className="w-3.5 h-3.5 text-indigo-500" /> Staying at: {day.lodging}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {result.itinerary && result.itinerary.length > 7 && (
                      <div className="flex justify-center mt-6">
                        <button
                          type="button"
                          onClick={() => setShowAllDays(!showAllDays)}
                          className="bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-400 border border-sky-200/50 dark:border-sky-900/30 px-6 py-3.5 rounded-xl font-bold text-xs transition-all shadow-sm hover:shadow-md cursor-pointer flex items-center gap-1.5"
                        >
                          {showAllDays ? (
                            <>Collapse to First 7 Days</>
                          ) : (
                            <>Show All {result.itinerary.length} Days (Reveal Remaining {result.itinerary.length - 7} Days)</>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. FLIGHTS TAB */}
                {activeTab === "flights" && (
                  <div className="flex flex-col gap-5">
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 font-bold mb-1">
                      Showing matching flight routes compiled by Flight Agent:
                    </div>
                    {result.flights?.map((flight: any, idx: number) => (
                      <div key={idx} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-2xl p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/20 border border-sky-100/50 dark:border-sky-900/30 flex items-center justify-center text-sky-500 flex-shrink-0">
                            <Plane className="w-6 h-6" />
                          </div>
                          <div>
                            <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-[10px] font-bold text-zinc-600 dark:text-zinc-400">
                              {flight.flightNumber || "Direct Route"}
                            </span>
                            <h4 className="font-bold text-base mt-1">{flight.airline}</h4>
                            <p className="text-2xs text-zinc-400 dark:text-zinc-500 mt-0.5 font-bold uppercase tracking-wider">Source: {flight.source}</p>
                          </div>
                        </div>

                        <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-4 text-center md:text-left border-t md:border-t-0 md:border-x border-zinc-100 dark:border-zinc-800/80 pt-4 md:pt-0 md:px-6">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-wider font-bold">Departure</span>
                            <span className="font-extrabold text-sm">{flight.departure?.iata} - {flight.departure?.airport}</span>
                            <span className="text-2xs text-zinc-500 dark:text-zinc-400 font-semibold">{new Date(flight.departure?.time).toLocaleString()}</span>
                            <span className="text-2xs text-zinc-400">Terminal {flight.departure?.terminal || "1"}</span>
                          </div>

                          <div className="flex flex-col items-center justify-center hidden md:flex">
                            <span className="text-2xs text-zinc-400 dark:text-zinc-500 uppercase tracking-wider font-bold">Duration</span>
                            <div className="w-20 border-b border-dashed border-zinc-300 dark:border-zinc-700 relative my-1">
                              <Plane className="w-3.5 h-3.5 text-zinc-400 absolute left-1/2 -translate-x-1/2 -top-1.5 rotate-90" />
                            </div>
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-bold">Avg. Flight Time</span>
                          </div>

                          <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-wider font-bold">Arrival</span>
                            <span className="font-extrabold text-sm">{flight.arrival?.iata} - {flight.arrival?.airport}</span>
                            <span className="text-2xs text-zinc-500 dark:text-zinc-400 font-semibold">{new Date(flight.arrival?.time).toLocaleString()}</span>
                            <span className="text-2xs text-zinc-400">Terminal {flight.arrival?.terminal || "2"}</span>
                          </div>
                        </div>

                        <div className="text-left md:text-right flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-2 border-t md:border-t-0 pt-4 md:pt-0">
                          <div>
                            <div className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Price Estimate</div>
                            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{flight.price}</div>
                          </div>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 capitalize">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" /> {flight.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 3. HOTELS TAB */}
                {activeTab === "hotels" && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {result.hotels?.map((hotel: any, idx: number) => (
                      <div key={idx} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-2xl p-5 shadow-2xs flex flex-col justify-between transition-all">
                        <div className="flex flex-col gap-3">
                          <div className="flex justify-between items-start gap-2">
                            <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/30 flex items-center justify-center text-indigo-500 flex-shrink-0">
                              <Hotel className="w-5 h-5" />
                            </div>
                            <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 font-bold px-2 py-0.5 rounded-md text-2xs border border-amber-200/30 dark:border-amber-900/30">
                              ★ {hotel.rating}
                            </span>
                          </div>

                          <div>
                            <h4 className="font-extrabold text-base tracking-tight leading-snug">{hotel.name}</h4>
                            <p className="text-2xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mt-1">{hotel.location}</p>
                          </div>

                          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium mt-1">
                            {hotel.description}
                          </p>
                        </div>

                        <div className="border-t border-zinc-150 dark:border-zinc-800/80 mt-5 pt-4 flex items-center justify-between">
                          <div>
                            <div className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold">Nightly Tariff</div>
                            <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{hotel.pricePerNight}</div>
                          </div>
                          <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-semibold uppercase bg-zinc-50 dark:bg-zinc-800 px-2 py-0.5 rounded">
                            {hotel.source?.split(" ")[0] || "LLM"} Verified
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4. ADVICE & TIPS TAB */}
                {activeTab === "tips" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Packing Checklist */}
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-2 mb-1">
                        <Backpack className="w-5 h-5 text-indigo-500" />
                        <h4 className="font-extrabold text-base tracking-tight">Custom Packing Checklist</h4>
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                        {result.finalPlan?.packingList?.map((item: string, idx: number) => (
                          <li key={idx} className="flex items-center gap-2 p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg border border-zinc-100 dark:border-zinc-800/50">
                            <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full flex-shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Local Advice */}
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-2 mb-1">
                        <Info className="w-5 h-5 text-sky-500" />
                        <h4 className="font-extrabold text-base tracking-tight">Destination Logistics & Tips</h4>
                      </div>
                      <div className="flex flex-col gap-2.5 text-xs font-semibold">
                        {result.finalPlan?.localTips?.map((tip: string, idx: number) => (
                          <div key={idx} className="p-3 bg-zinc-50 dark:bg-zinc-900 border-l-3 border-sky-500 rounded-r-lg dark:border-sky-600">
                            <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed font-medium">{tip}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Budget Breakdown */}
                    <div className="md:col-span-2 mt-4 bg-zinc-50 dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                      <h4 className="font-extrabold text-base tracking-tight mb-4 flex items-center gap-2">
                        <IndianRupee className="w-5 h-5 text-emerald-500" /> Estimated Cost Matrix
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="p-3 bg-white dark:bg-zinc-800/40 rounded-xl border border-zinc-150/60 dark:border-zinc-800 flex flex-col justify-between">
                          <div>
                            <span className="text-2xs text-zinc-400 font-bold uppercase tracking-wider">Flights</span>
                            <div className="text-base font-black text-zinc-800 dark:text-zinc-200 mt-1">{result.finalPlan?.costEstimation?.flights}</div>
                          </div>
                          <span className="text-[10px] text-zinc-500 font-semibold mt-1">Round-trip Ticket</span>
                        </div>
                        <div className="p-3 bg-white dark:bg-zinc-800/40 rounded-xl border border-zinc-150/60 dark:border-zinc-800 flex flex-col justify-between">
                          <div>
                            <span className="text-2xs text-zinc-400 font-bold uppercase tracking-wider">Lodging</span>
                            <div className="text-base font-black text-zinc-800 dark:text-zinc-200 mt-1">{result.finalPlan?.costEstimation?.lodging}</div>
                          </div>
                          <span className="text-[10px] text-zinc-500 font-semibold mt-1">{getDaysCount(result.input.startDate, result.input.endDate)} Nights</span>
                        </div>
                        <div className="p-3 bg-white dark:bg-zinc-800/40 rounded-xl border border-zinc-150/60 dark:border-zinc-800 flex flex-col justify-between">
                          <div>
                            <span className="text-2xs text-zinc-400 font-bold uppercase tracking-wider">Activities</span>
                            <div className="text-base font-black text-zinc-800 dark:text-zinc-200 mt-1">{result.finalPlan?.costEstimation?.activities}</div>
                          </div>
                          <span className="text-[10px] text-zinc-500 font-semibold mt-1">{getDaysCount(result.input.startDate, result.input.endDate) + 1} Days</span>
                        </div>
                        <div className="p-3 bg-white dark:bg-zinc-800/40 rounded-xl border border-zinc-150/60 dark:border-zinc-800 flex flex-col justify-between">
                          <div>
                            <span className="text-2xs text-zinc-400 font-bold uppercase tracking-wider">Food & Misc</span>
                            <div className="text-base font-black text-zinc-800 dark:text-zinc-200 mt-1">{result.finalPlan?.costEstimation?.foodAndMisc}</div>
                          </div>
                          <span className="text-[10px] text-zinc-500 font-semibold mt-1">{getDaysCount(result.input.startDate, result.input.endDate) + 1} Days</span>
                        </div>
                        <div className="col-span-2 md:col-span-1 p-3 bg-emerald-500/10 dark:bg-emerald-950/20 rounded-xl border border-emerald-550/20 flex flex-col justify-between">
                          <div>
                            <span className="text-2xs text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">Total</span>
                            <div className="text-base font-black text-emerald-600 dark:text-emerald-400 mt-1">{result.finalPlan?.costEstimation?.total}</div>
                          </div>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">All Inclusive</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. AGENT EXECUTION LOGS */}
                {activeTab === "logs" && (
                  <div className="flex flex-col gap-5">
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 font-bold mb-2">
                      Inspect the raw nodes and execution traces of your LangGraph session:
                    </div>

                    <div className="flex flex-col gap-4 font-mono text-xs">
                      {result.logs?.map((log: AgentLog, idx: number) => (
                        <div key={idx} className="bg-zinc-950 rounded-xl border border-zinc-800 overflow-hidden text-zinc-300">
                          <div className="bg-zinc-900 px-4 py-3 flex items-center justify-between border-b border-zinc-800 font-bold text-2xs uppercase tracking-wider">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-pulse" />
                              <span className="text-indigo-400">{log.agent}</span>
                            </div>
                            <span className="text-zinc-500">Step {idx + 1}</span>
                          </div>
                          <div className="p-4 flex flex-col gap-3 font-semibold leading-relaxed">
                            <div>
                              <span className="text-zinc-500 font-bold">{`❯ Log:`}</span> {log.message}
                            </div>
                            {log.data && (
                              <details className="mt-2 group">
                                <summary className="cursor-pointer text-2xs text-sky-400 font-bold hover:text-sky-300 select-none outline-none">
                                  {`[+] View payload output`}
                                </summary>
                                <pre className="bg-black/60 p-3 rounded-lg border border-zinc-900 mt-2 overflow-x-auto text-[10px] text-zinc-400 max-h-[220px]">
                                  {JSON.stringify(log.data, null, 2)}
                                </pre>
                              </details>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-10 mt-16 bg-white dark:bg-zinc-900/30 text-center text-xs text-zinc-500 dark:text-zinc-400 font-semibold transition-colors">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© {new Date().getFullYear()} AI Travel Planner. Pair programmed with Antigravity AI.</div>
          <div className="flex gap-4">
            <span className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors">Next.js 16</span>
            <span>•</span>
            <span className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors">LangGraph</span>
            <span>•</span>
            <span className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors">Gemini 3.5 Flash</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
