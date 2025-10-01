#!/bin/bash

# Start ngrok for the local development server
echo "Starting ngrok for port 3003..."
ngrok http 3003 --log=stdout
