// What you see when something in the page breaks, instead of nothing at all.

import { Component, type ReactNode } from "react";

type Props = { children: ReactNode };

export class ErrorPage extends Component<Props, { broken: boolean }> {

    state = { broken: false };

    static getDerivedStateFromError(): { broken: boolean } {
        return { broken: true };
    }

    render(): ReactNode {
        if (!this.state.broken) return this.props.children;
        return (
            <main className="notice">
                <h1>Something went wrong</h1>
                <p>Reload the page to go on. If you were in a game, you get back into it.</p>
                <button className="button yellow" onClick={() => location.reload()}>Reload the page</button>
            </main>
        );
    }
}
