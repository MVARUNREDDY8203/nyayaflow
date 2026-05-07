import sys
from backend.services.action_generator import process_document
import json

def test():
    pdf_path = r"C:\Users\varunreddy.m\Documents\nyayaflow\Lalloo_vs_State_Of_U_P_on_1_May_2026.PDF"
    print(f"Testing PDF: {pdf_path}")
    try:
        with open(pdf_path, "rb") as f:
            pdf_bytes = f.read()
        
        print(f"Read {len(pdf_bytes)} bytes")
        result = process_document(pdf_bytes)
        print("Success!")
        print(json.dumps(result, indent=2))
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test()
