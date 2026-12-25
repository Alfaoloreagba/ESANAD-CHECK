import React from "react";
import { AlertTriangle, RotateCw } from "lucide-react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMsg = error?.message || "An unexpected rendering error occurred.";
    try {
      const parsed = JSON.parse(displayMsg) as { error?: string };
      if (parsed && typeof parsed.error === "string") {
        displayMsg = parsed.error;
      }
    } catch {
      // Keep original message
    }
    return { hasError: true, message: displayMsg };
  }

  componentDidCatch(error: Error) {
    console.error("Application ErrorBoundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8FC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE3EF] rounded-xl p-7 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-[#FFF4EC] text-[#EA580C] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#0B1E59]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#4C5B73] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1436A0] rounded-md hover:bg-[#0E287A] transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Reload ESANAD Check</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
