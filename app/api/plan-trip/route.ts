import { NextResponse } from "next/server";
import { Annotation, StateGraph } from "@langchain/langgraph";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

// Initialize Gemini model
const googleApiKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;

// Multi-Agent State Definition
const StateAnnotation = Annotation.Root({
  input: Annotation<any>(),
  flights: Annotation<any[]>({
    reducer: (left, right) => right,
    default: () => [],
  }),
  hotels: Annotation<any[]>({
    reducer: (left, right) => right,
    default: () => [],
  }),
  itinerary: Annotation<any[]>({
    reducer: (left, right) => right,
    default: () => [],
  }),
  finalPlan: Annotation<any>({
    reducer: (left, right) => right,
    default: () => null,
  }),
  logs: Annotation<any[]>({
    reducer: (left, right) => left.concat(right),
    default: () => [],
  }),
});

// JSON extraction helper
function parseJsonSafe(text: string): any {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch (e) {
    // Try to extract content inside ```json ... ``` or ``` ... ```
    const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (match && match[1]) {
      try {
        return JSON.parse(match[1].trim());
      } catch (err) {
        // Fall through
      }
    }
    // Final regex attempt to isolate JSON structure
    const startIdx = trimmed.indexOf("[");
    const startObjIdx = trimmed.indexOf("{");
    let targetStart = -1;
    let targetEnd = -1;

    if (startIdx !== -1 && (startObjIdx === -1 || startIdx < startObjIdx)) {
      targetStart = startIdx;
      targetEnd = trimmed.lastIndexOf("]");
    } else if (startObjIdx !== -1) {
      targetStart = startObjIdx;
      targetEnd = trimmed.lastIndexOf("}");
    }

    if (targetStart !== -1 && targetEnd !== -1) {
      const candidate = trimmed.substring(targetStart, targetEnd + 1);
      try {
        return JSON.parse(candidate);
      } catch (err) {
        // Fall through
      }
    }
    throw new Error("Unable to parse JSON from text: " + text.slice(0, 100) + "...");
  }
}

// Travel Pricing and Duration Helper
interface TravelPricingConfig {
  nights: number;
  days: number;
  isInternational: boolean;
  flightCost: number;
  nightlyLodgingRate: number;
  dailyActivitiesRate: number;
  dailyFoodRate: number;
  totalFlightsCost: number;
  totalLodgingCost: number;
  totalActivitiesCost: number;
  totalFoodCost: number;
  totalEstimatedCost: number;
}

function calculateTravelPricing(
  origin: string,
  destination: string,
  startDate: string,
  endDate: string,
  budget: string
): TravelPricingConfig {
  // Nights / Days
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = end.getTime() - start.getTime();
  const nights = Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24))) || 1;
  const days = nights + 1;

  // International Check
  // Check if either origin or destination does not refer to standard Indian airports/cities
  const indianKeywords = ["delhi", "goa", "mumbai", "bom", "del", "goi", "blr", "bangalore", "india", "chennai", "kolkata", "hyderabad", "pune", "kochi", "jaipur"];
  const oLower = origin.toLowerCase();
  const dLower = destination.toLowerCase();
  
  const isOriginIndian = indianKeywords.some(kw => oLower.includes(kw));
  const isDestIndian = indianKeywords.some(kw => dLower.includes(kw));
  
  const isInternational = !isOriginIndian || !isDestIndian;

  // Pricing Matrix based on Budget and Destination Type (INR, ₹)
  let flightCost = 0;
  let nightlyLodgingRate = 0;
  let dailyActivitiesRate = 0;
  let dailyFoodRate = 0;

  if (budget === "Luxury") {
    flightCost = isInternational ? 165000 : 25000;
    nightlyLodgingRate = isInternational ? 35000 : 16000;
    dailyActivitiesRate = isInternational ? 12000 : 5500;
    dailyFoodRate = isInternational ? 15000 : 7000;
  } else if (budget === "Business") {
    flightCost = isInternational ? 85000 : 14000;
    nightlyLodgingRate = isInternational ? 18000 : 6500;
    dailyActivitiesRate = isInternational ? 6000 : 2000;
    dailyFoodRate = isInternational ? 8000 : 3000;
  } else { // Economy
    flightCost = isInternational ? 45000 : 6000;
    nightlyLodgingRate = isInternational ? 7000 : 2500;
    dailyActivitiesRate = isInternational ? 2500 : 800;
    dailyFoodRate = isInternational ? 3500 : 1200;
  }

  const totalFlightsCost = flightCost;
  const totalLodgingCost = nightlyLodgingRate * nights;
  const totalActivitiesCost = dailyActivitiesRate * days;
  const totalFoodCost = dailyFoodRate * days;
  const totalEstimatedCost = totalFlightsCost + totalLodgingCost + totalActivitiesCost + totalFoodCost;

  return {
    nights,
    days,
    isInternational,
    flightCost,
    nightlyLodgingRate,
    dailyActivitiesRate,
    dailyFoodRate,
    totalFlightsCost,
    totalLodgingCost,
    totalActivitiesCost,
    totalFoodCost,
    totalEstimatedCost
  };
}

// 1. FLIGHT AGENT
async function flightAgent(state: typeof StateAnnotation.State) {
  const { origin, destination, startDate, endDate, budget, notes } = state.input;
  const pricing = calculateTravelPricing(origin, destination, startDate, endDate, budget);
  const aviationStackKey = process.env.AVIATIONSTACK_API_KEY;
  let flightsData: any[] = [];
  let logMessage = "";
  let isMock = true;

  if (aviationStackKey && aviationStackKey !== "YOUR_AVIATIONSTACK_KEY") {
    try {
      // Query flight API (e.g. check for active flights)
      // Since aviationstack requires direct parameters, we query routes or flights
      const queryParams = new URLSearchParams({
        access_key: aviationStackKey,
        limit: "5",
      });
      // Filter by airports if the input format looks like IATA codes
      if (origin.length === 3) queryParams.append("dep_iata", origin.toUpperCase());
      if (destination.length === 3) queryParams.append("arr_iata", destination.toUpperCase());

      const response = await fetch(`https://api.aviationstack.com/v1/flights?${queryParams.toString()}`);
      if (response.ok) {
        const result = await response.json();
        if (result.data && result.data.length > 0) {
          flightsData = result.data.map((f: any) => ({
            airline: f.airline?.name || "Unknown Airline",
            flightNumber: `${f.airline?.iata || ""}${f.flight?.number || ""}`.trim() || "N/A",
            departure: {
              airport: f.departure?.airport || origin,
              iata: f.departure?.iata || "",
              time: f.departure?.scheduled || startDate,
              terminal: f.departure?.terminal || "T1",
            },
            arrival: {
              airport: f.arrival?.airport || destination,
              iata: f.arrival?.iata || "",
              time: f.arrival?.scheduled || endDate,
              terminal: f.arrival?.terminal || "T2",
            },
            price: "₹" + pricing.flightCost.toLocaleString("en-IN"),
            status: f.flight_status || "scheduled",
            source: "Aviation Stack API",
          }));
          logMessage = `Connected to Aviation Stack API. Found ${flightsData.length} active flight routes from ${origin} to ${destination}.`;
          isMock = false;
        }
      }
    } catch (err: any) {
      console.error("Aviation Stack query failed, falling back to LLM simulation:", err.message);
    }
  }

  // Fallback / LLM-guided generation of flight options
  if (isMock) {
    const model = new ChatGoogleGenerativeAI({
      apiKey: googleApiKey,
      model: "gemini-1.5-flash",
      temperature: 0.2,
    });

    const flightPrompt = `
      You are the Flight Agent in a travel planner app.
      Generate 3 realistic flight options for the following travel request:
      - Origin: ${origin}
      - Destination: ${destination}
      - Start Date: ${startDate}
      - End Date: ${endDate}
      - Budget Category: ${budget}
      - Notes: ${notes || "None"}

      Suggested flight price for a ${budget} ${pricing.isInternational ? "International" : "Domestic"} trip is around ₹${pricing.flightCost.toLocaleString("en-IN")}.

      Return ONLY a JSON array containing 3 objects with the following schema:
      [
        {
          "airline": "Airline Name",
          "flightNumber": "AA123",
          "departure": {
            "airport": "Airport Name",
            "iata": "IATA Code",
            "time": "YYYY-MM-DDT00:00:00 (realistic flight time on start date)",
            "terminal": "Terminal"
          },
          "arrival": {
            "airport": "Airport Name",
            "iata": "IATA Code",
            "time": "YYYY-MM-DDT00:00:00",
            "terminal": "Terminal"
          },
          "price": "₹INR (realistic price in Indian Rupees with ₹ symbol based on budget)",
          "status": "scheduled",
          "source": "LLM Generated"
        }
      ]

      CRITICAL: All price values must be returned in Indian Rupees (INR) prefixed with the ₹ symbol.
    `;

    try {
      const response = await model.invoke(flightPrompt);
      flightsData = parseJsonSafe(response.content as string);
      logMessage = `Aviation Stack API key not configured or failed. Synthesized 3 realistic flight schedules using Google Gemini matching the dates and budget.`;
    } catch (err: any) {
      // Hardcoded fallback if LLM also fails
      flightsData = [
        {
          airline: "SkyFlow Airlines",
          flightNumber: "SF102",
          departure: { airport: origin, iata: origin.slice(0, 3).toUpperCase(), time: `${startDate}T08:30:00`, terminal: "A" },
          arrival: { airport: destination, iata: destination.slice(0, 3).toUpperCase(), time: `${startDate}T13:45:00`, terminal: "2" },
          price: "₹" + pricing.flightCost.toLocaleString("en-IN"),
          status: "scheduled",
          source: "Static Fallback",
        }
      ];
      logMessage = "Fallback activated due to model processing error. Created basic schedule.";
    }
  }

  return {
    flights: flightsData,
    logs: [
      {
        agent: "Flight Agent",
        message: logMessage,
        data: flightsData,
      },
    ],
  };
}

// 2. HOTEL AGENT
async function hotelAgent(state: typeof StateAnnotation.State) {
  const { destination, startDate, endDate, budget, notes } = state.input;
  const pricing = calculateTravelPricing(state.input.origin || "DEL", destination, startDate, endDate, budget);
  const tavilyKey = process.env.TAVILY_API_KEY;
  let hotelsData: any[] = [];
  let logMessage = "";
  let isMock = true;

  if (tavilyKey && tavilyKey !== "YOUR_TAVILY_KEY") {
    try {
      const searchQuery = `best hotels in ${destination} for a ${budget} travel budget, client preferences: ${notes || "comfortable"}`;
      const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query: searchQuery,
          search_depth: "basic",
          max_results: 3,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        // Use LLM to extract structured hotel details from Tavily search results
        const model = new ChatGoogleGenerativeAI({
          apiKey: googleApiKey,
          model: "gemini-1.5-flash",
          temperature: 0.1,
        });

        const extractionPrompt = `
          You are the Hotel Agent. You need to structure hotels from search results into a clean JSON array.
          Search Results: ${JSON.stringify(result.results)}
          Target Budget: ${budget}
          
          Suggested nightly lodging rate for a ${budget} ${pricing.isInternational ? "International" : "Domestic"} hotel is around ₹${pricing.nightlyLodgingRate.toLocaleString("en-IN")}.

          Generate 3 hotel recommendations matching these search results.
          Return ONLY a JSON array matching the schema:
          [
            {
              "name": "Hotel Name",
              "rating": "4.5/5",
              "pricePerNight": "₹INR (e.g. ₹6,500)",
              "location": "Sub-neighborhood or address description",
              "description": "Brief summary of amenities, style, and why it is recommended based on search context.",
              "source": "Tavily Search + LLM Extraction"
            }
          ]

          CRITICAL: All pricePerNight values must be returned in Indian Rupees (INR) prefixed with the ₹ symbol.
        `;
        const llmResult = await model.invoke(extractionPrompt);
        hotelsData = parseJsonSafe(llmResult.content as string);
        logMessage = `Successfully queried Tavily Search for hotels in ${destination}. Extracted 3 verified properties using Gemini.`;
        isMock = false;
      }
    } catch (err: any) {
      console.error("Tavily Hotel search failed, falling back to LLM simulation:", err.message);
    }
  }

  if (isMock) {
    const model = new ChatGoogleGenerativeAI({
      apiKey: googleApiKey,
      model: "gemini-1.5-flash",
      temperature: 0.3,
    });

    const hotelPrompt = `
      You are the Hotel Agent in a travel planner app.
      Generate 3 highly realistic hotel recommendations in ${destination} for the period from ${startDate} to ${endDate}.
      The client budget is: ${budget}.
      Preferences: ${notes || "None"}

      Suggested nightly lodging rate is around ₹${pricing.nightlyLodgingRate.toLocaleString("en-IN")} per night.

      Return ONLY a JSON array of 3 hotels with this schema:
      [
        {
          "name": "Hotel Name",
          "rating": "4.2/5",
          "pricePerNight": "₹INR (realistic nightly rate in Indian Rupees)",
          "location": "Area or neighborhood within ${destination}",
          "description": "Detailed description of rooms, amenities (e.g. pool, breakfast, wifi), and distance to main sights.",
          "source": "LLM Simulated Recommendations"
        }
      ]

      CRITICAL: All pricePerNight values must be returned in Indian Rupees (INR) prefixed with the ₹ symbol.
    `;

    try {
      const response = await model.invoke(hotelPrompt);
      hotelsData = parseJsonSafe(response.content as string);
      logMessage = `Tavily API key not configured or failed. Generated 3 optimal lodging choices using Google Gemini LLM context for ${destination}.`;
    } catch (err) {
      hotelsData = [
        {
          name: "Standard Comfort Hotel",
          rating: "4.0/5",
          pricePerNight: "₹" + pricing.nightlyLodgingRate.toLocaleString("en-IN"),
          location: "Central District",
          description: "Comfortable and convenient location with essential amenities.",
          source: "Static Fallback",
        }
      ];
      logMessage = "Fallback activated due to model processing error. Generated default lodging.";
    }
  }

  return {
    hotels: hotelsData,
    logs: [
      {
        agent: "Hotel Agent",
        message: logMessage,
        data: hotelsData,
      },
    ],
  };
}

// 3. ITINERARY AGENT
async function itineraryAgent(state: typeof StateAnnotation.State) {
  const { origin, destination, startDate, endDate, budget, notes } = state.input;
  const pricing = calculateTravelPricing(origin, destination, startDate, endDate, budget);
  const { flights, hotels } = state;

  const model = new ChatGoogleGenerativeAI({
    apiKey: googleApiKey,
    model: "gemini-1.5-flash",
    temperature: 0.4,
  });

  const prompt = `
    You are the Itinerary Agent. Synthesize the selected flights and hotels into a complete day-by-day itinerary.
    
    Trip Details:
    - Origin: ${origin}
    - Destination: ${destination}
    - Start Date: ${startDate}
    - End Date: ${endDate}
    - Budget: ${budget}
    - User Preferences: ${notes || "None"}
    
    Selected Flight Info:
    ${JSON.stringify(flights, null, 2)}
    
    Selected Hotel Options:
    ${JSON.stringify(hotels, null, 2)}
    
    Task:
    Create a day-by-day travel plan. Be highly descriptive. Incorporate flights on arrival/departure days, specify meals, recommend local spots, and align with the user's budget and notes.
    
    Suggested daily activities cost is around ₹${pricing.dailyActivitiesRate.toLocaleString("en-IN")} per day. The trip is ${pricing.days} days.

    Return ONLY a JSON array of day objects:
    [
      {
        "day": 1,
        "title": "Arrival & Initial Exploration",
        "morning": "Details of what to do in morning (including flight if applicable)",
        "afternoon": "Details of afternoon activities",
        "evening": "Details of dinner and evening activities",
        "meals": {
          "breakfast": "Hotel or local spot recommendation",
          "lunch": "Recommended local lunch spot",
          "dinner": "Recommended dinner spot with budget level matching"
        },
        "lodging": "Hotel name (must match one of the recommended hotels, e.g. the first one)",
        "activitiesCost": "₹INR estimate (e.g. ₹1,500)"
      }
    ]

    CRITICAL: All activitiesCost values must be returned in Indian Rupees (INR) prefixed with the ₹ symbol.
  `;

  let itineraryData = [];
  let logMessage = "";

  try {
    const response = await model.invoke(prompt);
    itineraryData = parseJsonSafe(response.content as string);
    logMessage = `Successfully aggregated flights and lodging to construct a custom ${itineraryData.length}-day travel schedule.`;
  } catch (err: any) {
    console.error("Itinerary generation failed:", err.message);
    itineraryData = [
      {
        day: 1,
        title: "Welcome to " + destination,
        morning: "Check into hotel and unpack.",
        afternoon: "Walk around the neighborhood to get oriented.",
        evening: "Dinner at a local restaurant.",
        meals: { breakfast: "N/A", lunch: "Local café", dinner: "Traditional eatery" },
        lodging: hotels[0]?.name || "Local Hotel",
        activitiesCost: "₹" + pricing.dailyActivitiesRate.toLocaleString("en-IN"),
      }
    ];
    logMessage = "Failed to construct detailed itinerary with LLM, generated simplified fallback schedule.";
  }

  return {
    itinerary: itineraryData,
    logs: [
      {
        agent: "Itinerary Agent",
        message: logMessage,
        data: itineraryData,
      },
    ],
  };
}

// 4. FINAL AGENT
async function finalAgent(state: typeof StateAnnotation.State) {
  const { origin, destination, startDate, endDate, budget } = state.input;
  const pricing = calculateTravelPricing(origin, destination, startDate, endDate, budget);
  const { flights, hotels, itinerary } = state;

  const model = new ChatGoogleGenerativeAI({
    apiKey: googleApiKey,
    model: "gemini-1.5-flash",
    temperature: 0.3,
  });

  const prompt = `
    You are the Final Agent. Your role is validation, cost estimation, and final advice compilation.
    Review the full state:
    - Input: ${JSON.stringify(state.input, null, 2)}
    - Flights: ${JSON.stringify(flights, null, 2)}
    - Hotels: ${JSON.stringify(hotels, null, 2)}
    - Itinerary: ${JSON.stringify(itinerary, null, 2)}
    
    Perform these checks:
    1. Validation: Verify dates and logistical logic.
    2. Budget estimation: Calculate flight cost, hotel cost (nights * price/night), activities cost, food cost, and total estimated expense.
    
    Expected dynamic cost targets for this trip:
    - Suggested flights cost: ₹${pricing.totalFlightsCost.toLocaleString("en-IN")}.
    - Suggested lodging cost: ₹${pricing.totalLodgingCost.toLocaleString("en-IN")} (based on ${pricing.nights} nights at ₹${pricing.nightlyLodgingRate.toLocaleString("en-IN")}/night).
    - Suggested activities cost: ₹${pricing.totalActivitiesCost.toLocaleString("en-IN")} (based on ${pricing.days} days at ₹${pricing.dailyActivitiesRate.toLocaleString("en-IN")}/day).
    - Suggested food & misc cost: ₹${pricing.totalFoodCost.toLocaleString("en-IN")} (based on ${pricing.days} days at ₹${pricing.dailyFoodRate.toLocaleString("en-IN")}/day).
    - Suggested total budget: ₹${pricing.totalEstimatedCost.toLocaleString("en-IN")}.

    Return ONLY a JSON object matching this schema:
    {
      "summary": "Executive overview of the planned trip, welcoming and exciting.",
      "packingList": ["Item 1", "Item 2", "Item 3", "..."],
      "localTips": [
        "Transit: e.g. Buy a Suica card",
        "Customs: e.g. No tipping in restaurants",
        "Weather: e.g. Expect light rain, carry a compact umbrella"
      ],
      "costEstimation": {
        "flights": "₹INR estimate (e.g. ₹18,000)",
        "lodging": "₹INR estimate (e.g. ₹32,000)",
        "activities": "₹INR estimate (e.g. ₹12,000)",
        "foodAndMisc": "₹INR estimate (e.g. ₹15,000)",
        "total": "₹INR total estimate (e.g. ₹77,000)"
      }
    }

    CRITICAL: All cost estimation values must be in Indian Rupees (INR) prefixed with the ₹ symbol.
  `;

  let finalPlanData = null;
  let logMessage = "";

  try {
    const response = await model.invoke(prompt);
    finalPlanData = parseJsonSafe(response.content as string);
    logMessage = `Validated trip schedules, completed cost estimation: Total estimated budget is ${finalPlanData.costEstimation.total}. Generated packing lists and local tips.`;
  } catch (err: any) {
    console.error("Final Agent processing failed:", err.message);
    finalPlanData = {
      summary: `Your trip to ${destination} is ready!`,
      packingList: ["Clothes", "Toiletries", "Travel Documents", "Chargers"],
      localTips: ["Carry cash", "Plan local transport in advance"],
      costEstimation: {
        flights: "₹" + pricing.totalFlightsCost.toLocaleString("en-IN"),
        lodging: "₹" + pricing.totalLodgingCost.toLocaleString("en-IN"),
        activities: "₹" + pricing.totalActivitiesCost.toLocaleString("en-IN"),
        foodAndMisc: "₹" + pricing.totalFoodCost.toLocaleString("en-IN"),
        total: "₹" + pricing.totalEstimatedCost.toLocaleString("en-IN"),
      },
    };
    logMessage = "Activated simplified final plan compilation due to processing error.";
  }

  return {
    finalPlan: finalPlanData,
    logs: [
      {
        agent: "Final Agent",
        message: logMessage,
        data: finalPlanData,
      },
    ],
  };
}

// POST handler for the Next.js API Route
export async function POST(req: Request) {
  try {
    if (!googleApiKey) {
      return NextResponse.json(
        { error: "GOOGLE_API_KEY or GEMINI_API_KEY environment variable is missing on the server. Please set it in your environment." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { origin, destination, startDate, endDate, budget, notes } = body;

    // Basic Validation
    if (!origin || !destination || !startDate || !endDate || !budget) {
      return NextResponse.json(
        { error: "Missing required fields: origin, destination, startDate, endDate, budget" },
        { status: 400 }
      );
    }

    // Build LangGraph StateGraph
    const workflow = new StateGraph(StateAnnotation)
      .addNode("flightAgent", flightAgent)
      .addNode("hotelAgent", hotelAgent)
      .addNode("itineraryAgent", itineraryAgent)
      .addNode("finalAgent", finalAgent)
      .addEdge("__start__", "flightAgent")
      .addEdge("flightAgent", "hotelAgent")
      .addEdge("hotelAgent", "itineraryAgent")
      .addEdge("itineraryAgent", "finalAgent")
      .addEdge("finalAgent", "__end__");

    const app = workflow.compile();

    // Invoke Graph
    const initialState = {
      input: { origin, destination, startDate, endDate, budget, notes },
      flights: [],
      hotels: [],
      itinerary: [],
      finalPlan: null,
      logs: [],
    };

    const finalState = await app.invoke(initialState);

    return NextResponse.json(finalState);
  } catch (error: any) {
    console.error("Travel planner compilation error:", error);
    return NextResponse.json(
      { error: error.message || "An error occurred while compiling your travel itinerary." },
      { status: 500 }
    );
  }
}
