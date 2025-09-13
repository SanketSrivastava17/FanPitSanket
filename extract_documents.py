#!/usr/bin/env python3
"""
Script to extract text from PDF and DOCX files
"""

import PyPDF2
from docx import Document
import sys
import os

def extract_pdf_text(pdf_path):
    """Extract text from PDF file"""
    try:
        with open(pdf_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            text = ""
            for page_num in range(len(pdf_reader.pages)):
                page = pdf_reader.pages[page_num]
                text += page.extract_text() + "\n"
            return text
    except Exception as e:
        return f"Error reading PDF: {str(e)}"

def extract_docx_text(docx_path):
    """Extract text from DOCX file"""
    try:
        doc = Document(docx_path)
        text = ""
        for paragraph in doc.paragraphs:
            text += paragraph.text + "\n"
        return text
    except Exception as e:
        return f"Error reading DOCX: {str(e)}"

def main():
    base_path = "c:\\Users\\Sanket\\Desktop\\fanPitApp"
    pdf_path = os.path.join(base_path, "assignment-prd.pdf")
    docx_path = os.path.join(base_path, "assignment-prd.docx")
    
    print("=" * 60)
    print("ASSIGNMENT REQUIREMENTS EXTRACTION")
    print("=" * 60)
    
    # Try PDF first
    if os.path.exists(pdf_path):
        print("\n### PDF CONTENT ###")
        pdf_text = extract_pdf_text(pdf_path)
        print(pdf_text)
    else:
        print(f"PDF file not found: {pdf_path}")
    
    # Try DOCX
    if os.path.exists(docx_path):
        print("\n### DOCX CONTENT ###")
        docx_text = extract_docx_text(docx_path)
        print(docx_text)
    else:
        print(f"DOCX file not found: {docx_path}")

if __name__ == "__main__":
    main()
