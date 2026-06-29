import sqlite3
conn = sqlite3.connect('career_nexus.db')
cursor = conn.cursor()
cursor.execute("UPDATE applications SET status = 'queued'")
conn.commit()
print('Fixed stuck apps')
conn.close()
