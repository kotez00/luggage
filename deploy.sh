
#!/bin/bash

# A simple script to add, commit, and push changes to GitHub.
#
# USAGE:
# 1. Make the script executable (only needs to be done once):
#    chmod +x deploy.sh
#
# 2. Run the script with your commit message:
#    ./deploy.sh "Your commit message"

# Exit immediately if a command exits with a non-zero status.
set -e

# --- Configuration ---
# You can change the default branch name here if you use something other than 'main'.
BRANCH="main"

# Check if a commit message was provided as an argument.
if [ -z "$1" ]; then
  echo "Error: No commit message provided."
  echo "Usage: ./deploy.sh \"Your commit message\""
  exit 1
fi

# 1. Add all new and modified files to the staging area.
echo "Staging all changes..."
git add .

# 2. Commit the changes with the message provided as the first argument.
echo "Committing changes..."
git commit -m "$1"

# 3. Push the changes to the remote repository's main branch.
echo "Pushing changes to GitHub on branch '$BRANCH'..."
git push origin $BRANCH

echo ""
echo "✅ Successfully pushed to GitHub!"
