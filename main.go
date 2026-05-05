package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"

	"github.com/google/generative-ai-go/genai"
	"github.com/joho/godotenv"
	"google.golang.org/api/option"
)

// Request structure expected from your ai.js frontend
type AIRequest struct {
	System string `json:"system"`
	Prompt string `json:"prompt"`
}

// Response structure expected by your ai.js frontend
type AIResponse struct {
	Text string `json:"text"`
}

func main() {
	// 1. Load the .env file
	err := godotenv.Load()
	if err != nil {
		log.Println("Warning: No .env file found. Make sure GEMINI_API_KEY is set in your environment.")
	}

	apiKey := os.Getenv("GEMINI_API_KEY")
	if apiKey == "" {
		log.Fatal("GEMINI_API_KEY environment variable not set")
	}

	// 2. Serve your static frontend files from the "public" folder
	fs := http.FileServer(http.Dir("./public"))
	http.Handle("/", fs)

	// 3. Handle the AI API endpoint
	http.HandleFunc("/api/ai", func(w http.ResponseWriter, r *http.Request) {
		handleAIRequest(w, r, apiKey)
	})

	// 4. Start the server
	port := "8080"
	fmt.Printf("Server is running on http://localhost:%s\n", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}

func handleAIRequest(w http.ResponseWriter, r *http.Request, apiKey string) {
	// Only accept POST requests
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Decode the JSON sent from your frontend
	var req AIRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON payload", http.StatusBadRequest)
		return
	}

	// Connect to Gemini
	ctx := context.Background()
	client, err := genai.NewClient(ctx, option.WithAPIKey(apiKey))
	if err != nil {
		http.Error(w, fmt.Sprintf("Failed to create client: %v", err), http.StatusInternalServerError)
		return
	}
	defer client.Close()

	// Use the recommended fast model
	model := client.GenerativeModel("gemini-2.5-flash")

	// Apply the system instruction if the frontend provided one
	if req.System != "" {
		model.SystemInstruction = &genai.Content{
			Parts: []genai.Part{genai.Text(req.System)},
		}
	}

	// Generate the response
	resp, err := model.GenerateContent(ctx, genai.Text(req.Prompt))
	if err != nil {
		http.Error(w, fmt.Sprintf("Failed to generate content: %v", err), http.StatusInternalServerError)
		return
	}

	// Extract the text from Gemini's response
	var responseText string
	if len(resp.Candidates) > 0 && len(resp.Candidates[0].Content.Parts) > 0 {
		if part, ok := resp.Candidates[0].Content.Parts[0].(genai.Text); ok {
			responseText = string(part)
		}
	}

	// Send the JSON response back to your ai.js frontend
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(AIResponse{Text: responseText})
}