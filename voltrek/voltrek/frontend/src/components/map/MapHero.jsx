import React from "react";
import { Box, Container, Typography, Button } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function MapHero() {
  const nav = useNavigate();

  return (
    <Box
      sx={{
        position: "absolute",
        top: 70,
        left: 0,
        zIndex: 2000,
        width: "100%",
        pointerEvents: "none",
      }}
    >
      <Container
        maxWidth="lg"
        sx={{
          display: "flex",
          alignItems: "center",
          pt: 2,
          pb: 2,
        }}
      >
        {/* Glass card */}
        <Box
          sx={{
            // width: "50%",
            // p: 4,
            // borderRadius: "20px",
            // backdropFilter: "blur(10px)",
            // background: "rgba(0, 0, 0, 0.35)",
            // border: "1px solid rgba(255, 255, 255, 0.25)",
            // boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
            // pointerEvents: "auto",
            // transform: "translateY(0)",
            // transition: "0.3s ease",
            // ":hover": {
            //   backdropFilter: "blur(14px)",
            //   background: "rgba(0, 0, 0, 0.45)",
            // },
          }}
        >
          {/* Title */}
          <Typography
            variant="h2"
            sx={{
              fontWeight: 900,
              lineHeight: 1.2,
              color: "#FFFFFF",
              fontSize: "3rem",
              mb: 2,
              textShadow: "0 6px 20px rgba(0,0,0,0.7)",
            }}
          >
            Powering Your EV Journey
            <br />
            Across{" "}
            <span style={{ color: "#4FC3F7", textShadow: "0px 0px 10px #4FC3F7" }}>
              India
            </span>
          </Typography>

          {/* Sub text */}
          <Typography
            sx={{
              color: "#f0f0f0",
              fontSize: "10px",
              fontWeight: 200,
              mb: 3,
              opacity: 0.9,
              textShadow: "0 2px 8px rgba(0,0,0,0.5)",
            }}
          >
            Discover EV charging stations nationwide, plan routes, and travel
            smarter with live map support.
          </Typography>

          {/* Buttons */}
          <Box sx={{ display: "flex", gap: 2 }}>
            <Button
              variant="contained"
              size="large"
              sx={{
                fontSize: "1rem",
                padding: "12px 28px",
                borderRadius: "14px",
                background: "linear-gradient(90deg, #0288D1, #03A9F4)",
                boxShadow: "0 4px 20px rgba(3, 169, 244, 0.5)",
                ":hover": {
                  background: "linear-gradient(90deg, #03A9F4, #4FC3F7)",
                },
              }}
              onClick={() => nav("/map")}
            >
              Find Charging Stations
            </Button>

            <Button
              variant="outlined"
              size="large"
              sx={{
                fontSize: "1rem",
                padding: "12px 28px",
                borderRadius: "14px",
                color: "#ffffff",
                borderColor: "rgba(255,255,255,0.7)",
                backdropFilter: "blur(4px)",
                ":hover": {
                  borderColor: "#4FC3F7",
                  color: "#4FC3F7",
                },
              }}
              onClick={() => nav("/plan")}
            >
              Plan Your Route
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

