# ការណែនាំ Deploy FoodHub លើ AWS (EC2) — ភាសាខ្មែរ

ស្ថាបត្យកម្ម៖ **EC2 (Ubuntu 24.04)** មួយ ដែលមាន Nginx → Node.js (PM2) → MySQL

```
Browser ──► Nginx (80/443) ──► Node.js :3000 ──► MySQL (localhost)
```

---
## ជំហាន 1: បង្កើត EC2
1. AWS Console → **EC2 → Launch instance**
2. Name: `foodhub` | AMI: **Ubuntu Server 24.04 LTS** | Type: **t3.small** (t3.micro ក៏បាន)
3. **Key pair** → Create new (RSA, `.pem`) → ទាញយក ហើយរក្សាទុកឱ្យល្អ
4. **Network settings → Security group** បើកតែ៖
   - SSH (22) → Source: **My IP**
   - HTTP (80) → Anywhere
   - HTTPS (443) → Anywhere
   - ⚠️ កុំបើក 3306 (MySQL) និង 3000
5. Storage: 20 GB → Launch
6. (ណែនាំ) EC2 → **Elastic IPs → Allocate → Associate** ជាមួយ instance ដើម្បីកុំឱ្យ IP ប្តូរ

## ជំហាន 2: Connect ទៅ Server
Windows/Mac/Linux Terminal៖
```bash
chmod 400 foodhub.pem                      # Mac/Linux តែប៉ុណ្ណោះ
ssh -i foodhub.pem ubuntu@<EC2-PUBLIC-IP>
```

## ជំហាន 3: ដំឡើងកម្មវិធី
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs mysql-server nginx unzip
sudo npm install -g pm2
node -v && mysql --version && nginx -v        # ពិនិត្យ
```

## ជំហាន 4: Upload Project
នៅលើ **computer អ្នក** (folder ដែលមាន zip)៖
```bash
scp -i foodhub.pem FoodHub_Restaurant_Management_System_fixed.zip ubuntu@<EC2-IP>:~
```
នៅលើ **server**៖
```bash
unzip FoodHub_Restaurant_Management_System_fixed.zip -d foodhub
cd foodhub
```

## ជំហាន 5: បង្កើត Database
```bash
sudo mysql < database/foodhub.sql

nano deploy/create-db-user.sql      # ប្តូរ CHANGE_THIS_DB_PASSWORD ជាពាក្យសម្ងាត់ខ្លាំង
sudo mysql < deploy/create-db-user.sql
```
ពិនិត្យ៖
```bash
mysql -u foodhub_user -p foodhub -e "SHOW TABLES;"
```

## ជំហាន 6: កំណត់ `.env`
```bash
cp .env.example .env
nano .env
```
ត្រូវប្តូរ៖
- `DB_PASSWORD` = ពាក្យសម្ងាត់ដូចជំហាន 5
- `ADMIN_USER` / `ADMIN_PASS` = ឈ្មោះ និងពាក្យសម្ងាត់សម្រាប់ចូលគេហទំព័រ (យ៉ាងតិច 8 តួ)

រក្សាទុក៖ `Ctrl+O` → `Enter` → `Ctrl+X` ហើយបិទសិទ្ធិ៖ `chmod 600 .env`

## ជំហាន 7: Run App ជាមួយ PM2
```bash
npm install --omit=dev
pm2 start deploy/ecosystem.config.js
pm2 save
pm2 startup          # វានឹងបង្ហាញ command មួយ → ចម្លង ហើយ run វា
curl http://127.0.0.1:3000/api/health      # ត្រូវបាន {"status":"ok","app":"FoodHub"}
```
បើមាន error៖ `pm2 logs foodhub`

## ជំហាន 8: ដំឡើង Nginx
```bash
sudo cp deploy/nginx-foodhub.conf /etc/nginx/sites-available/foodhub
sudo nano /etc/nginx/sites-available/foodhub     # ប្តូរ your-domain.com (ឬសរសេរ _ បើគ្មាន domain)
sudo ln -s /etc/nginx/sites-available/foodhub /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl restart nginx
```
បើក Browser៖ `http://<EC2-IP>` → វានឹងសួរ Username/Password (ដែលអ្នកដាក់ក្នុង `.env`) ✅

## ជំហាន 9: HTTPS (ត្រូវមាន Domain)
1. នៅ DNS របស់ domain បន្ថែម **A record** → Elastic IP របស់ EC2
2. រង់ចាំ DNS ធ្វើបច្ចុប្បន្នភាព (ប៉ុន្មាននាទី) ហើយ៖
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```
ជ្រើស Redirect HTTP → HTTPS។ Certbot នឹង renew ដោយស្វ័យប្រវត្តិ។

> ⚠️ Login ប្រើ Basic Auth ដែលផ្ញើពាក្យសម្ងាត់ជា base64។ **ត្រូវតែប្រើ HTTPS** ទើបមានសុវត្ថិភាព។ បើគ្មាន domain មិនគួរប្រើជាមួយទិន្នន័យពិតទេ។

## ជំហាន 10: Backup ស្វ័យប្រវត្តិ
```bash
mkdir -p ~/backups
sudo crontab -e
```
បន្ថែមបន្ទាត់នេះ (backup រាល់ម៉ោង 2 ព្រឹក)៖
```
0 2 * * * /home/ubuntu/foodhub/deploy/backup.sh
```

---
## ការ Update Code ពេលក្រោយ
```bash
# upload zip/ឯកសារថ្មី ជំនួសរួច
cd ~/foodhub
npm install --omit=dev
pm2 restart foodhub
```

## ដោះស្រាយបញ្ហាញឹកញាប់
| បញ្ហា | មូលហេតុ / ដំណោះស្រាយ |
|---|---|
| Browser មិនបើក | Security Group មិនទាន់បើក port 80 / Nginx មិន run: `sudo systemctl status nginx` |
| 502 Bad Gateway | Node មិន run: `pm2 status`, `pm2 logs foodhub` |
| App ចេញភ្លាម "Missing required .env" | ភ្លេចបំពេញ `.env` (DB_USER, ADMIN_USER, ADMIN_PASS) |
| "Access denied for user" | `DB_USER/DB_PASSWORD` ក្នុង `.env` ខុសនឹង MySQL |
| "Cannot load data" | មិនទាន់ import `database/foodhub.sql` |
| ភ្លេច password admin | កែ `.env` រួច `pm2 restart foodhub` |
| ចង់ឱ្យប្រើ MySQL ក្រៅ (RDS) | ដាក់ `DB_HOST=<rds-endpoint>` ក្នុង `.env` ហើយបើក SG របស់ RDS ឱ្យ EC2 ចូលបាន |
