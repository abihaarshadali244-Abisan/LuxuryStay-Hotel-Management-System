import re

# Read the original ui.jsx
with open('src/components/ui.jsx', 'r') as f:
    content = f.read()

# Read the enhanced components
with open('ui_enhanced.jsx', 'r') as f:
    enhanced = f.read()

# Define component names to replace
components = ['BarChart3D', 'Donut3D', 'ProgressBars', 'LineChart', 'LineChart2']

# For each component, find it in original and replace with enhanced version
for comp in components:
    # Find the component in enhanced file
    pattern = r'export function ' + comp + r'\('
    match = re.search(pattern, enhanced)
    if not match:
        print(f"Component {comp} not found in enhanced file")
        continue
    
    start = match.start()
    # Find the end of the function - next export or end of file
    # Find the next "export function" after this one
    next_export = re.search(r'\nexport function ', enhanced[start+1:])
    if next_export:
        end = start + 1 + next_export.start()
    else:
        end = len(enhanced)
    
    enhanced_component = enhanced[start:end].strip()
    
    # Now find and replace in original
    orig_pattern = r'export function ' + comp + r'\('
    orig_match = re.search(orig_pattern, content)
    if not orig_match:
        print(f"Component {comp} not found in original file")
        continue
    
    orig_start = orig_match.start()
    # Find the end of the function in original - next export or end of file
    orig_next_export = re.search(r'\nexport function ', content[orig_start+1:])
    if orig_next_export:
        orig_end = orig_start + 1 + orig_next_export.start()
    else:
        orig_end = len(content)
    
    # Replace
    content = content[:orig_start] + enhanced_component + '\n\n' + content[orig_end:]
    print(f"Replaced {comp}")

# Write the result
with open('src/components/ui.jsx', 'w') as f:
    f.write(content)

print("Done!")