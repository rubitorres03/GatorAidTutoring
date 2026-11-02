# Credentials Folder

## The purpose of this folder is to store all credentials needed to log into your server and databases. This is important for many reasons. But the two most important reasons is
    1. Grading , servers and databases will be logged into to check code and functionality of application. Not changes will be unless directed and coordinated with the team.
    2. Help. If a class TA or class CTO needs to help a team with an issue, this folder will help facilitate this giving the TA or CTO all needed info AND instructions for logging into your team's server. 

## Server Access

`EC2 Server IP: 18.216.106.165`

SSH Username: cto

### SSH Instructions

The CTO's SSH public key has been authorized for the `cto` account. More specifically, the ones from https://github.com/asouza88.keys

Connect to the server with:

`ssh cto@<EC2_PUBLIC_IP>`

The `cto` account has sudo privileges. To obtain a root shell:

sudo -i


## Database Access

Database Host: 127.0.0.1

Database Port: 3306

Database Name: team_app

Database Username: cto

Database Password: IbzzZ112J?)


### Accessing MySQL from the Server

First SSH into the server:

`ssh cto@<EC2_PUBLIC_IP>`

Then connect to MySQL and our DB:

`mysql -u cto -p team_app`

Enter the database password when prompted.


## MySQL Workbench Access

The database is not exposed directly to the Internet.
Connect through SSH tunneling.

Connection Method:
Standard TCP/IP over SSH

SSH Hostname: <EC2_PUBLIC_IP>

SSH Username: cto

SSH authentication: CTO SSH key


MySQL Hostname: 127.0.0.1

MySQL Server Port: 3306

MySQL Username: cto

MySQL Password: <CTO_DATABASE_PASSWORD>

Default Schema: team_app


# Most important things to Remember
## These values need to kept update to date throughout the semester. <br>
## <strong>Failure to do so will result it points be deducted from milestone submissions.</strong><br>
## You may store the most of the above in this README.md file. DO NOT Store the SSH key or any keys in this README.md file.
