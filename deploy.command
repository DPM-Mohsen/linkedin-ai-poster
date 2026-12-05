#!/bin/zsh
# Double-click this file to publish the latest LinkedIn AI Poster changes.
eval "$(/opt/homebrew/bin/brew shellenv zsh)" 2>/dev/null
cd "$(dirname "$0")" || exit 1
git add .
if git diff --cached --quiet; then
  echo "Nothing new to publish."
else
  git commit -m "Update LinkedIn AI Poster ($(date '+%Y-%m-%d %H:%M'))"
fi
git push && echo "" && echo "Done. Vercel will update the site in about a minute."
echo ""
echo "You can close this window."
