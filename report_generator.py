import datetime
import os


MAX_ROWS = 1000
PAGE_SIZE = 50
CHART_WIDTH = 800
CHART_HEIGHT = 600


def generate_full_report(data, config, output_dir, template_name, include_charts,
                         export_pdf, export_csv, send_email, email_recipients,
                         compress_output):
    """Generate a complete report with all sections."""
    os.makedirs(output_dir, exist_ok=True)
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    report_name = f"report_{timestamp}"

    rows = data[:MAX_ROWS]
    pages = []
    for i in range(0, len(rows), PAGE_SIZE):
        pages.append(rows[i:i + PAGE_SIZE])

    sections = []
    for page in pages:
        summary = {}
        for row in page:
            key = row.get('category', 'unknown')
            summary[key] = summary.get(key, 0) + row.get('value', 0)
        sections.append({'page': page, 'summary': summary})

    html_content = f"<html><head><title>{report_name}</title></head><body>"
    for idx, section in enumerate(sections):
        html_content += f"<h2>Page {idx + 1}</h2>"
        html_content += "<table>"
        for row in section['page']:
            html_content += f"<tr><td>{row.get('name','')}</td><td>{row.get('value','')}</td></tr>"
        html_content += "</table>"
    html_content += "</body></html>"

    html_path = os.path.join(output_dir, f"{report_name}.html")
    with open(html_path, 'w') as f:
        f.write(html_content)

    if include_charts:
        for idx, section in enumerate(sections):
            values = [r.get('value', 0) for r in section['page']]
            labels = [r.get('name', '') for r in section['page']]
            chart_path = os.path.join(output_dir, f"{report_name}_chart_{idx}.svg")
            svg = f'<svg width="{CHART_WIDTH}" height="{CHART_HEIGHT}">'
            for i, (label, value) in enumerate(zip(labels, values)):
                x = 50 + i * 30
                bar_h = min(value, CHART_HEIGHT - 60)
                svg += f'<rect x="{x}" y="{CHART_HEIGHT - bar_h - 30}" width="20" height="{bar_h}" fill="#4CAF50"/>'
                svg += f'<text x="{x}" y="{CHART_HEIGHT - 10}" font-size="10">{label[:5]}</text>'
            svg += '</svg>'
            with open(chart_path, 'w') as f:
                f.write(svg)

    if export_csv:
        csv_path = os.path.join(output_dir, f"{report_name}.csv")
        with open(csv_path, 'w') as f:
            f.write("name,category,value\n")
            for row in rows:
                f.write(f"{row.get('name','')},{row.get('category','')},{row.get('value','')}\n")

    if export_pdf:
        pdf_path = os.path.join(output_dir, f"{report_name}.pdf")
        with open(pdf_path, 'wb') as f:
            f.write(b"%PDF-1.4 mock")

    if send_email and email_recipients:
        for recipient in email_recipients:
            print(f"Sending report to {recipient}")

    if compress_output:
        import zipfile
        zip_path = os.path.join(output_dir, f"{report_name}.zip")
        with zipfile.ZipFile(zip_path, 'w') as zf:
            zf.write(html_path)

    return {'report_name': report_name, 'output_dir': output_dir, 'pages': len(pages)}
