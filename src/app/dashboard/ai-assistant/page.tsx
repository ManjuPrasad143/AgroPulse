"use client";

import React, { useState, type ChangeEvent } from "react";
import {
  Brain,
  Leaf,
  Cloud,
  TrendingUp,
  FlaskConical,
  FileText,
  Sparkles,
  MessageSquare,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { api } from "~/trpc/react";

type FarmerType = "small" | "marginal" | "medium" | "large";
type UrgencyType = "high" | "medium" | "low";

const CROPS = [
  "Wheat",
  "Rice",
  "Cotton",
  "Soybean",
  "Maize",
  "Tomato",
  "Onion",
  "Potato",
  "Sugarcane",
  "Chillies",
];
const STATES = [
  "Maharashtra",
  "Punjab",
  "Uttar Pradesh",
  "Gujarat",
  "Madhya Pradesh",
  "Karnataka",
  "Rajasthan",
  "Tamil Nadu",
  "West Bengal",
  "Andhra Pradesh",
];
const SEASONS = ["Kharif", "Rabi", "Zaid", "Summer", "Winter"];

function getUrgencyColor(urgency: string) {
  if (urgency === "high") return "text-red-600";
  if (urgency === "medium") return "text-amber-600";
  return "text-green-600";
}

export default function AIAssistantPage() {
  // Disease Detection State
  const [symptoms, setSymptoms] = useState("");
  const [diseaseCrop, setDiseaseCrop] = useState("");

  // Weather Recommendations State
  const [weatherState, setWeatherState] = useState("");
  const [weatherSeason, setWeatherSeason] = useState("");

  // Price Comparison State
  const [priceCrop, setPriceCrop] = useState("");
  const [priceState, setPriceState] = useState("");
  const [priceQuantity, setPriceQuantity] = useState("100");

  // Soil Analysis State
  const [soilType, setSoilType] = useState("loamy");
  const [soilPh, setSoilPh] = useState("6.5");
  const [nitrogenLevel, setNitrogenLevel] = useState("medium");
  const [phosphorusLevel, setPhosphorusLevel] = useState("medium");
  const [potassiumLevel, setPotassiumLevel] = useState("medium");
  const [soilCrop, setSoilCrop] = useState("");

  // Scheme Matching State
  const [farmSize, setFarmSize] = useState("");
  const [schemeState, setSchemeState] = useState("");
  const [farmerType, setFarmerType] = useState<FarmerType>("small");
  const [schemeCrops, setSchemeCrops] = useState("");

  // Negotiation State
  const [askingPrice, setAskingPrice] = useState("");
  const [buyerOffer, setBuyerOffer] = useState("");
  const [marketPrice, setMarketPrice] = useState("");
  const [negotiationCrop, setNegotiationCrop] = useState("");
  const [negotiationQty, setNegotiationQty] = useState("100");
  const [cropQuality, setCropQuality] = useState("A");
  const [urgency, setUrgency] = useState<UrgencyType>("medium");

  // API Mutations
  const diseaseDetection = api.ai.detectDisease.useMutation();
  const weatherRecommendations = api.ai.getWeatherRecommendations.useMutation();
  const priceComparison = api.ai.smartPriceCompare.useMutation();
  const soilAnalysis = api.ai.analyzeSoil.useMutation();
  const schemeMatching = api.ai.matchSchemes.useMutation();
  const negotiationAdvice = api.ai.getNegotiationAdvice.useMutation();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Brain className="text-secondary h-6 w-6" />
            AI Assistant
          </h1>
          <p className="text-muted-foreground">
            AI-powered tools for smart farming decisions
          </p>
        </div>
      </div>

      <Tabs defaultValue="disease" className="space-y-6">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
          <TabsTrigger
            value="disease"
            className="gap-1.5 py-2 text-xs sm:text-sm"
          >
            <Leaf className="h-4 w-4" />
            <span className="hidden sm:inline">Disease</span>
          </TabsTrigger>
          <TabsTrigger
            value="weather"
            className="gap-1.5 py-2 text-xs sm:text-sm"
          >
            <Cloud className="h-4 w-4" />
            <span className="hidden sm:inline">Weather</span>
          </TabsTrigger>
          <TabsTrigger
            value="prices"
            className="gap-1.5 py-2 text-xs sm:text-sm"
          >
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Prices</span>
          </TabsTrigger>
          <TabsTrigger value="soil" className="gap-1.5 py-2 text-xs sm:text-sm">
            <FlaskConical className="h-4 w-4" />
            <span className="hidden sm:inline">Soil</span>
          </TabsTrigger>
          <TabsTrigger
            value="schemes"
            className="gap-1.5 py-2 text-xs sm:text-sm"
          >
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Schemes</span>
          </TabsTrigger>
          <TabsTrigger
            value="negotiate"
            className="gap-1.5 py-2 text-xs sm:text-sm"
          >
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">Negotiate</span>
          </TabsTrigger>
        </TabsList>

        {/* Disease Detection Tab */}
        <TabsContent value="disease" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Leaf className="h-5 w-5 text-green-600" />
                Crop Disease Detection
              </CardTitle>
              <CardDescription>
                Describe your crop symptoms and get AI-powered diagnosis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Crop Type</Label>
                  <Select value={diseaseCrop} onValueChange={setDiseaseCrop}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select crop" />
                    </SelectTrigger>
                    <SelectContent>
                      {CROPS.map((crop) => (
                        <SelectItem key={crop} value={crop}>
                          {crop}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Describe Symptoms (min 10 characters)</Label>
                <Textarea
                  placeholder="E.g., Yellow spots on leaves, wilting stems, brown patches..."
                  value={symptoms}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                    setSymptoms(e.target.value)
                  }
                  rows={4}
                />
              </div>
              <Button
                onClick={() =>
                  diseaseDetection.mutate({ cropName: diseaseCrop, symptoms })
                }
                disabled={
                  !diseaseCrop ||
                  symptoms.length < 10 ||
                  diseaseDetection.isPending
                }
                className="w-full md:w-auto"
              >
                {diseaseDetection.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Detect Disease
                  </>
                )}
              </Button>
              {diseaseDetection.data && (
                <div className="mt-6 space-y-4 rounded-lg border border-green-200 bg-green-50 p-4">
                  <h4 className="flex items-center gap-2 font-semibold text-green-700">
                    <CheckCircle2 className="h-5 w-5" />
                    AI Diagnosis Result
                  </h4>
                  {diseaseDetection.data.possibleDiseases.map(
                    (
                      disease: {
                        name: string;
                        probability: number;
                        description: string;
                      },
                      i: number,
                    ) => (
                      <div key={i} className="rounded border bg-white p-3">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{disease.name}</span>
                          <span className="text-muted-foreground text-sm">
                            {(disease.probability * 100).toFixed(0)}% likely
                          </span>
                        </div>
                        <p className="text-muted-foreground mt-1 text-sm">
                          {disease.description}
                        </p>
                      </div>
                    ),
                  )}
                  {diseaseDetection.data.treatmentSuggestions.length > 0 && (
                    <div>
                      <h5 className="font-medium text-green-700">
                        Treatment Suggestions:
                      </h5>
                      <ul className="mt-1 list-inside list-disc text-sm">
                        {diseaseDetection.data.treatmentSuggestions.map(
                          (t: string, i: number) => (
                            <li key={i}>{t}</li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <span>Urgency:</span>
                    <span
                      className={
                        "font-medium " +
                        getUrgencyColor(diseaseDetection.data.urgency)
                      }
                    >
                      {diseaseDetection.data.urgency.toUpperCase()}
                    </span>
                    {diseaseDetection.data.consultExpert && (
                      <span className="text-red-600">(Consult an expert)</span>
                    )}
                  </div>
                </div>
              )}
              {diseaseDetection.error && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
                  <p className="flex items-center gap-2 text-red-700">
                    <AlertTriangle className="h-4 w-4" />
                    {diseaseDetection.error.message}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Weather Recommendations Tab */}
        <TabsContent value="weather" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-5 w-5 text-blue-600" />
                Weather-Based Recommendations
              </CardTitle>
              <CardDescription>
                Get personalized farming advice based on your location and
                season
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>State</Label>
                  <Select value={weatherState} onValueChange={setWeatherState}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATES.map((state) => (
                        <SelectItem key={state} value={state}>
                          {state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Season</Label>
                  <Select
                    value={weatherSeason}
                    onValueChange={setWeatherSeason}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select season" />
                    </SelectTrigger>
                    <SelectContent>
                      {SEASONS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                onClick={() =>
                  weatherRecommendations.mutate({
                    state: weatherState,
                    season: weatherSeason,
                  })
                }
                disabled={
                  !weatherState ||
                  !weatherSeason ||
                  weatherRecommendations.isPending
                }
                className="w-full md:w-auto"
              >
                {weatherRecommendations.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Getting Advice...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Get Recommendations
                  </>
                )}
              </Button>
              {weatherRecommendations.data && (
                <div className="mt-6 space-y-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
                  <h4 className="flex items-center gap-2 font-semibold text-blue-700">
                    <Cloud className="h-5 w-5" />
                    Weather Recommendations
                  </h4>
                  <div>
                    <h5 className="font-medium">Recommendations:</h5>
                    <ul className="mt-1 list-inside list-disc text-sm">
                      {weatherRecommendations.data.recommendations.map(
                        (r: string, i: number) => (
                          <li key={i}>{r}</li>
                        ),
                      )}
                    </ul>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded border bg-white p-3">
                      <h6 className="text-sm font-medium">Irrigation Advice</h6>
                      <p className="text-muted-foreground text-sm">
                        {weatherRecommendations.data.irrigationAdvice}
                      </p>
                    </div>
                    <div className="rounded border bg-white p-3">
                      <h6 className="text-sm font-medium">Harvesting Advice</h6>
                      <p className="text-muted-foreground text-sm">
                        {weatherRecommendations.data.harvestingAdvice}
                      </p>
                    </div>
                  </div>
                  <div className="text-sm">
                    <span className="font-medium">Pest Risk:</span>{" "}
                    <span
                      className={getUrgencyColor(
                        weatherRecommendations.data.pestRisk,
                      )}
                    >
                      {weatherRecommendations.data.pestRisk.toUpperCase()}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Prices Tab */}
        <TabsContent value="prices" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                Smart Price Comparison
              </CardTitle>
              <CardDescription>
                AI-powered price analysis with live mandi data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Crop</Label>
                  <Select value={priceCrop} onValueChange={setPriceCrop}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select crop" />
                    </SelectTrigger>
                    <SelectContent>
                      {CROPS.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Your State</Label>
                  <Select value={priceState} onValueChange={setPriceState}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Quantity (quintals)</Label>
                  <Input
                    type="number"
                    value={priceQuantity}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setPriceQuantity(e.target.value)
                    }
                  />
                </div>
              </div>
              <Button
                onClick={() =>
                  priceComparison.mutate({
                    cropName: priceCrop,
                    state: priceState,
                    quantity: parseFloat(priceQuantity) || 100,
                  })
                }
                disabled={
                  !priceCrop || !priceState || priceComparison.isPending
                }
                className="w-full md:w-auto"
              >
                {priceComparison.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Compare Prices
                  </>
                )}
              </Button>
              {priceComparison.data &&
                "bestMarket" in priceComparison.data &&
                priceComparison.data.bestMarket && (
                  <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4">
                    <h4 className="flex items-center gap-2 font-semibold text-green-700">
                      <Brain className="h-5 w-5" />
                      Best Market: {priceComparison.data.bestMarket.name}
                    </h4>
                    <p className="mt-1 text-green-700">
                      Price: ₹{priceComparison.data.bestMarket.price}/quintal
                    </p>
                    <p className="mt-2 text-sm text-green-600">
                      {priceComparison.data.recommendation}
                    </p>
                  </div>
                )}
              {priceComparison.data &&
                "message" in priceComparison.data &&
                priceComparison.data.message && (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <p className="text-amber-700">
                      {priceComparison.data.message}
                    </p>
                  </div>
                )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Soil Tab */}
        <TabsContent value="soil" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-amber-600" />
                Soil Health Analysis
              </CardTitle>
              <CardDescription>
                Get AI recommendations based on your soil data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label>Soil Type</Label>
                  <Select value={soilType} onValueChange={setSoilType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sandy">Sandy</SelectItem>
                      <SelectItem value="loamy">Loamy</SelectItem>
                      <SelectItem value="clay">Clay</SelectItem>
                      <SelectItem value="black">Black Cotton</SelectItem>
                      <SelectItem value="red">Red Soil</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>pH Level</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={soilPh}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setSoilPh(e.target.value)
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Nitrogen Level</Label>
                  <Select
                    value={nitrogenLevel}
                    onValueChange={setNitrogenLevel}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Phosphorus Level</Label>
                  <Select
                    value={phosphorusLevel}
                    onValueChange={setPhosphorusLevel}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Potassium Level</Label>
                  <Select
                    value={potassiumLevel}
                    onValueChange={setPotassiumLevel}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Current Crop (optional)</Label>
                  <Select value={soilCrop} onValueChange={setSoilCrop}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select crop" />
                    </SelectTrigger>
                    <SelectContent>
                      {CROPS.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                onClick={() =>
                  soilAnalysis.mutate({
                    soilType,
                    phLevel: parseFloat(soilPh) || undefined,
                    nitrogenLevel,
                    phosphorusLevel,
                    potassiumLevel,
                    currentCrop: soilCrop || undefined,
                  })
                }
                disabled={!soilType || soilAnalysis.isPending}
                className="w-full md:w-auto"
              >
                {soilAnalysis.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Analyze Soil
                  </>
                )}
              </Button>
              {soilAnalysis.data && (
                <div className="mt-6 space-y-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <h4 className="flex items-center gap-2 font-semibold text-amber-700">
                    <FlaskConical className="h-5 w-5" />
                    Soil Analysis Results
                  </h4>
                  <div>
                    <span className="text-muted-foreground text-sm">
                      Health Score
                    </span>
                    <p className="text-2xl font-bold text-amber-600">
                      {soilAnalysis.data.healthScore}/100
                    </p>
                  </div>
                  <div>
                    <h5 className="font-medium">Analysis:</h5>
                    <p className="mt-1 text-sm">{soilAnalysis.data.analysis}</p>
                  </div>
                  <div>
                    <h5 className="font-medium">Suitable Crops:</h5>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {soilAnalysis.data.suitableCrops.map(
                        (crop: string, i: number) => (
                          <span
                            key={i}
                            className="rounded bg-amber-100 px-2 py-1 text-sm"
                          >
                            {crop}
                          </span>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Negotiate Tab */}
        <TabsContent value="negotiate" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-indigo-600" />
                Negotiation Advice
              </CardTitle>
              <CardDescription>
                Get AI tips to negotiate better prices for your crops
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label>Crop</Label>
                  <Select
                    value={negotiationCrop}
                    onValueChange={setNegotiationCrop}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select crop" />
                    </SelectTrigger>
                    <SelectContent>
                      {CROPS.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Quantity (quintals)</Label>
                  <Input
                    type="number"
                    value={negotiationQty}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setNegotiationQty(e.target.value)
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Crop Quality</Label>
                  <Select value={cropQuality} onValueChange={setCropQuality}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">Grade A (Premium)</SelectItem>
                      <SelectItem value="B">Grade B (Good)</SelectItem>
                      <SelectItem value="C">Grade C (Average)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Your Asking Price (₹/quintal)</Label>
                  <Input
                    type="number"
                    placeholder="E.g., 2500"
                    value={askingPrice}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setAskingPrice(e.target.value)
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Buyer&apos;s Offer (₹/quintal)</Label>
                  <Input
                    type="number"
                    placeholder="E.g., 2200"
                    value={buyerOffer}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setBuyerOffer(e.target.value)
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Current Market Price (₹/quintal)</Label>
                  <Input
                    type="number"
                    placeholder="E.g., 2400"
                    value={marketPrice}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setMarketPrice(e.target.value)
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Urgency to Sell</Label>
                  <Select
                    value={urgency}
                    onValueChange={(v: string) => setUrgency(v as UrgencyType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low (Can wait)</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">
                        High (Need to sell soon)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                onClick={() =>
                  negotiationAdvice.mutate({
                    cropName: negotiationCrop,
                    quantity: parseFloat(negotiationQty) || 100,
                    yourAskingPrice: parseFloat(askingPrice),
                    buyerOffer: parseFloat(buyerOffer),
                    marketPrice: parseFloat(marketPrice),
                    cropQuality,
                    urgencyToSell: urgency,
                  })
                }
                disabled={
                  !negotiationCrop ||
                  !askingPrice ||
                  !buyerOffer ||
                  !marketPrice ||
                  negotiationAdvice.isPending
                }
                className="w-full md:w-auto"
              >
                {negotiationAdvice.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Getting Advice...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Get Negotiation Tips
                  </>
                )}
              </Button>
              {negotiationAdvice.data && (
                <div className="mt-6 space-y-4 rounded-lg border border-indigo-200 bg-indigo-50 p-4">
                  <h4 className="flex items-center gap-2 font-semibold text-indigo-700">
                    <MessageSquare className="h-5 w-5" />
                    Negotiation Strategy
                  </h4>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded border bg-white p-3">
                      <span className="text-muted-foreground text-sm">
                        Recommended Counter-Offer
                      </span>
                      <p className="text-xl font-bold text-indigo-600">
                        ₹{negotiationAdvice.data.recommendedCounterOffer}
                        /quintal
                      </p>
                    </div>
                    <div className="rounded border bg-white p-3">
                      <span className="text-muted-foreground text-sm">
                        Walk-Away Price
                      </span>
                      <p className="text-xl font-bold text-red-600">
                        ₹{negotiationAdvice.data.walkAwayPrice}/quintal
                      </p>
                    </div>
                  </div>
                  <div>
                    <h5 className="font-medium">Negotiation Tips:</h5>
                    <ul className="mt-1 list-inside list-disc text-sm">
                      {negotiationAdvice.data.negotiationTips.map(
                        (tip: string, i: number) => (
                          <li key={i}>{tip}</li>
                        ),
                      )}
                    </ul>
                  </div>
                  <div>
                    <h5 className="font-medium">Your Strong Points:</h5>
                    <ul className="mt-1 list-inside list-disc text-sm">
                      {negotiationAdvice.data.strongPoints.map(
                        (p: string, i: number) => (
                          <li key={i}>{p}</li>
                        ),
                      )}
                    </ul>
                  </div>
                  <div className="rounded bg-indigo-100 p-3">
                    <h5 className="font-medium">Closing Strategy:</h5>
                    <p className="mt-1 text-sm">
                      {negotiationAdvice.data.closingStrategy}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
