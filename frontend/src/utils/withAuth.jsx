import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const withAuth = (WrappedComponent) => {
    const AuthComponent = (props) => {
        const router = useNavigate();
        const [isAuthenticated, setIsAuthenticated] = useState(false);

        useEffect(() => {
            const token = localStorage.getItem("token");
            if (!token || token === "undefined") {
                router("/auth", { replace: true });
                return;
            }
            setIsAuthenticated(true);
        }, [router]);

        if (!isAuthenticated) return null;

        return <WrappedComponent {...props} />
    }

    AuthComponent.displayName = `withAuth(${WrappedComponent.displayName || WrappedComponent.name || "Component"})`;
    return AuthComponent;
}

export default withAuth;