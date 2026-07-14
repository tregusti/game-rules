#!/bin/bash
jq -r '.tool_response.filePath // .tool_input.file_path' | {
  read -r f
  npx oxfmt "$f"
} 2>/dev/null || true
