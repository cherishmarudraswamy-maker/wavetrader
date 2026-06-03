import asyncio, httpx, re

HEADERS = {'User-Agent': 'WaveTrader research@wavetrader.app'}
BASE = 'https://www.sec.gov/Archives/edgar/data/1067983/000119312526226661/'

async def test():
    async with httpx.AsyncClient() as client:
        # Check the HTML index page to find all documents
        idx_url = BASE + '0001193125-26-226661-index.htm'
        r = await client.get(idx_url, headers=HEADERS, timeout=10)
        print('HTML Index status:', r.status_code)
        print('HTML size:', len(r.text))
        # Look for xml file references in the HTML
        links = re.findall(r'href="([^"]+\.(xml|txt))"', r.text, re.IGNORECASE)
        print('Doc links found:', links)

asyncio.run(test())
