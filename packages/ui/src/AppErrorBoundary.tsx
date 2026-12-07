import { Component, ReactNode } from 'react';
import { useServiceStatusStore } from '@mf-project/global-state';

type ServiceKey = 'demo2' | 'demo1';

interface Props {
  children: ReactNode;
  service?: ServiceKey;
}

interface State {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };
  private unsubscribe: (() => void) | null = null;

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidMount() {
    const { service } = this.props;
    if (!service || !this.isShellMode()) return;

    let prevNonce = useServiceStatusStore.getState().retryNonce;
    this.unsubscribe = useServiceStatusStore.subscribe((s) => {
      if (s.retryNonce !== prevNonce) {
        prevNonce = s.retryNonce;
        if (this.state.hasError) {
          this.setState({ hasError: false });
        }
      }
    });
  }

  componentWillUnmount() {
    this.unsubscribe?.();
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('[AppErrorBoundary]', error, info.componentStack);
    const { service } = this.props;
    if (service && this.isShellMode()) {
      useServiceStatusStore.getState().setError(service);
    }
  }

  componentDidUpdate(_: Props, prevState: State) {
    if (prevState.hasError && !this.state.hasError) {
      const { service } = this.props;
      if (service && this.isShellMode()) {
        // 자식 렌더 완료 후 다음 tick에 에러 씬 해제
        setTimeout(() => {
          if (!this.state.hasError) {
            useServiceStatusStore.getState().clearError();
          }
        }, 0);
      }
    }
  }

  private isShellMode(): boolean {
    return typeof window !== 'undefined' && !!(window as any).__MF_PROJECT_SHELL__;
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}
