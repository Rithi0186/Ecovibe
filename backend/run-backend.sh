#!/usr/bin/env bash
# EcoVibe 2.0 - Spring Boot Backend Runner
set -e

cd "$(dirname "$0")"

echo "========================================="
echo "   Starting EcoVibe 2.0 Backend (Spring Boot)"
echo "========================================="

# Check Java
if ! command -v java &> /dev/null; then
    echo "❌ Java 17+ is required but not found in PATH."
    exit 1
fi

JAVA_VERSION=$(java -version 2>&1 | awk -F '"' '/version/ {print $2}')
echo "☕ Using Java version: $JAVA_VERSION"

# If Maven is available locally
if command -v mvn &> /dev/null; then
    echo "🚀 Launching via system Maven..."
    mvn spring-boot:run
    exit 0
fi

# Fallback: Download Apache Maven binary if not present
MAVEN_DIR="$HOME/.m2/apache-maven-3.9.9"
if [ ! -d "$MAVEN_DIR" ]; then
    echo "📦 Downloading Apache Maven 3.9.9 for one-command run..."
    mkdir -p "$HOME/.m2"
    curl -fsSL https://archive.apache.org/dist/maven/maven-3/3.9.9/binaries/apache-maven-3.9.9-bin.tar.gz | tar -xz -C "$HOME/.m2"
fi

export PATH="$MAVEN_DIR/bin:$PATH"
echo "🚀 Launching Spring Boot Backend on http://localhost:8080 ..."
mvn spring-boot:run

