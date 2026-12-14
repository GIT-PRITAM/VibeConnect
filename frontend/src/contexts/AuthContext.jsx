import { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from 'axios';
import httpStatus from "http-status";
import server from "../environment";

export const AuthContext = createContext({});

const client = axios.create({
    baseURL: server ? `${server}/api/v1/users` : undefined,
})

//axios interceptor

client.interceptors.request.use(
    (config) => {
        if (!server) {
            return Promise.reject(new Error(
                "The production backend URL is not configured. Set VITE_PROD_BACKEND_URL in the frontend deployment settings and rebuild."
            ));
        }

        const token = localStorage.getItem("token");

        if (token && token !== "undefined") {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);



export const AuthProvider = ({ children }) => {

    const authContext = useContext(AuthContext);

    const [userData, setUserData] = useState(authContext);

    const router = useNavigate();

    const handleRegister = async (name, username, password) => {
        const request = await client.post("/register", {
            name: name,
            username: username,
            password: password
        });

        if (request.status === httpStatus.CREATED) {
            return request.data.message;
        }
    }

    const handleLogin = async (username, password) => {
        const request = await client.post("/login", {
            username: username,
            password: password
        });

        if (request.status === httpStatus.OK && request.data?.token) {
            localStorage.setItem("token", request.data.token);
            router("/home")
        }
    }

    const getHistoryOfUser = async () => {
        const request = await client.get("/get_all_activity");
        return request.data;
    }

    const addToUserHistory = async (meetingCode) => {
        return client.post("/add_to_activity", {
            meeting_code: meetingCode
        });
    }


    const data = {
        userData, setUserData, addToUserHistory, getHistoryOfUser, handleRegister, handleLogin
    }

    return (
        <AuthContext.Provider value={data}>
            {children}
        </AuthContext.Provider>
    )
}
