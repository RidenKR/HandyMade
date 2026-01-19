import os
import easyocr
import pandas as pd
import re
from glob import glob

# Configuration
SCORECARD_DIR = r"D:\Project\HandyMade\scoreCard" # Default, will update if found elsewhere
OUTPUT_FILE = "scorecard_summary.xlsx"
RAW_OUTPUT_FILE = "ocr_debug.txt"

def find_scorecard_dir(start_dir):
    for root, dirs, files in os.walk(start_dir):
        if "scoreCard" in dirs:
            return os.path.join(root, "scoreCard")
    return None

def parse_ocr_result(text_list):
    data_rows = []
    
    # Join for searching date
    full_text = "\n".join(text_list)
    
    # 1. Date Extraction
    date_match = re.search(r'(\d{4}\.\d{2}\.\d{2})', full_text)
    play_date = date_match.group(1) if date_match else None
    
    # 2. Course Name Extraction
    # Strategy: Find the date line index, then look at the next line.
    course_name = None
    if play_date:
        for i, line in enumerate(text_list):
            if play_date in line:
                # Look ahead for course name
                if i + 1 < len(text_list):
                    candidate = text_list[i+1].strip()
                    # Filter out common non-course words if necessary
                    if candidate and candidate not in ["챔린지", "챌린지", "스트로크", "마스터", "T2", "4명", "18H"]:
                         course_name = candidate
                    elif i + 2 < len(text_list): # Try next line if current is "Challenge" etc.
                         candidate2 = text_list[i+2].strip()
                         if candidate2 not in ["챔린지", "챌린지", "스트로크", "마스터", "T2", "4명", "18H"]:
                            course_name = candidate2
                break
    
    # Fallback for Course Name if Date not found or Course is vague
    if not course_name:
         # Heuristic: Check specifically for line after "월드스크린골프" if date is missing
         for i, line in enumerate(text_list):
             if "월드스크린골프" in line and i + 1 < len(text_list):
                 # If next line is date, we already handled it. If not, maybe it's course?
                 if not re.search(r'\d{4}\.\d{2}\.\d{2}', text_list[i+1]):
                     course_name = text_list[i+1]
                 else:
                     # Date is next, so Course is likely after Date (handled above)
                     pass
                 break

    # 3. Player and Score Extraction
    # Pattern: Name on one line, Score "77 (+5)" on next line.
    # We scan all lines.
    
    # Regex for score line: e.g., "77 (+5)", "72 (0)", "69 (-3)"
    score_pattern = re.compile(r'^(\d{2,3})\s*\(([+-]?\d+)\)$')
    
    extracted_players = set() # To avoid duplicates
    
    for i, line in enumerate(text_list):
        line = line.strip()
        match = score_pattern.match(line)
        if match:
            total_score = match.group(0) # "77 (+5)"
            # stroke = match.group(1)
            
            # Helper to find name: Look at preceding line
            if i > 0:
                name_candidate = text_list[i-1].strip()
                
                # Cleanup Name
                name_candidate = name_candidate.replace(':', '').replace('.', '').replace("'", "").strip()
                
                # Filter invalid names
                if name_candidate in ["골프", "SCORE", "PUTT", "PAR", "HOLE", "", "이글 이하", "버디", "보기", "더블보기 이상"]:
                    continue
                
                # Deduplicate
                if (name_candidate, total_score) not in extracted_players:
                    data_rows.append({
                        "날짜": play_date,
                        "코스명": course_name,
                        "플레이어": name_candidate,
                        "점수": total_score
                    })
                    extracted_players.add((name_candidate, total_score))
                    
    return data_rows

def main():
    # Initialize Reader
    print("Initializing EasyOCR...")
    reader = easyocr.Reader(['ko', 'en'], gpu=False)
    
    target_dir = SCORECARD_DIR
    if not os.path.exists(target_dir):
        # Fallback search
        found = find_scorecard_dir(r"D:\Project")
        if found:
            target_dir = found
        else:
             print("Could not find 'scoreCard' directory.")
             return

    image_extensions = ['*.jpg', '*.jpeg', '*.png', '*.bmp']
    image_files = []
    for ext in image_extensions:
        image_files.extend(glob(os.path.join(target_dir, ext)))
        
    print(f"Found {len(image_files)} images.")
    
    all_results = []
    
    # Prepare debug file
    # We will overwrite existing debug file
    
    for img_path in image_files:
        print(f"Processing {os.path.basename(img_path)}...")
        try:
            result = reader.readtext(img_path, detail=0)
            
            # Parse
            rows = parse_ocr_result(result)
            
            if not rows:
                 # If no rows found, add a row with file name only to indicate failure
                 all_results.append({
                     "소스파일": os.path.basename(img_path),
                     "날짜": None,
                     "코스명": None,
                     "플레이어": "Extraction Failed",
                     "점수": None
                 })
            else:
                for row in rows:
                    row["소스파일"] = os.path.basename(img_path)
                    all_results.append(row)
            
        except Exception as e:
            print(f"Error processing {img_path}: {e}")
            all_results.append({
                "소스파일": os.path.basename(img_path),
                "날짜": "Error",
                "코스명": str(e),
                "플레이어": None,
                "점수": None
            })
                
    # Save to Excel
    if all_results:
        df = pd.DataFrame(all_results)
        # Reorder columns
        columns = ["날짜", "코스명", "플레이어", "점수", "소스파일"]
        # Ensure all cols exist
        for col in columns:
            if col not in df.columns:
                df[col] = None
        df = df[columns]
        
        df.to_excel(OUTPUT_FILE, index=False)
        print(f"Saved summary to {OUTPUT_FILE}")
    else:
        print("No results extracted.")

if __name__ == "__main__":
    main()
