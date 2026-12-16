from app.services.llm import respond

output = respond("You are a helpful assistant.", "Is Temba Bavuma current captain of the South African cricket team?")
print(output)