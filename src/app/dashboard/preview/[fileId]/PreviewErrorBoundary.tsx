"use client";

import { Component, type ReactNode } from "react";
import { Button } from "@/Components/ui/button";

type PreviewErrorBoundaryProps = {
  children: ReactNode;
  title: string;
  reloadHint: string;
  reloadLabel: string;
  resetKey: string;
};

type PreviewErrorBoundaryState = {
  error: Error | null;
};

export class PreviewErrorBoundary extends Component<
  PreviewErrorBoundaryProps,
  PreviewErrorBoundaryState
> {
  state: PreviewErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): PreviewErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: PreviewErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.error) {
      const isUpdateDepth = /maximum update depth/i.test(this.state.error.message);

      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 py-12 text-center">
          <p className="max-w-md text-sm font-medium text-destructive">
            {isUpdateDepth ? this.props.title : this.state.error.message}
          </p>
          <p className="max-w-md text-sm text-muted-foreground">{this.props.reloadHint}</p>
          <Button type="button" onClick={this.handleReload}>
            {this.props.reloadLabel}
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
